import { Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import {
  ReceivablesCurrency,
  ReceivablesQuery,
  ReceivablesResponse,
} from '@nexo/contracts';
import { ProfitAdapter, PROFIT_ADAPTER } from '../sync/profit.adapter';
import { noteDueDate, pendingNoteFilter } from '../../common/profit/pending-notes';
import {
  aggregate,
  documentsForOutput,
  filterDocs,
  mapPaymentAging,
  mapPayments,
  mapRawDoc,
  optionsFromDocs,
  PaymentMap,
  ReceivablesDoc,
} from './receivables.calculations';

// ============================================================
// Cuentas por cobrar — análisis de vencimiento (solo lectura).
//
// Una sola lectura a Profit por ventana de caché: documentos abiertos de
// `dbo.docum_cc` enriquecidos con cliente, cartera, tipo, zona y segmento,
// más los abonos de `dbo.cobros`/`dbo.reng_cob` (último pago, cobrado de 90
// días y cobranza de 12 meses con su cumplimiento).
//
// El saldo de `docum_cc` es vivo. Se incluyen adelantos y notas de crédito
// (`saldo > 0`) para poder mostrar el «a favor» y el neto; el cálculo separa
// débitos y créditos por `tipo_doc`.
//
// La consulta es estática y parametrizada; los filtros del usuario se aplican
// en memoria sobre la foto. Nunca se escribe en Profit.
// ============================================================

const MAX_DOCUMENTS = 5000;
const QUERY_LIMIT = MAX_DOCUMENTS + 1;
const COLLECTED_MAX_DOCUMENTS = 15000;
const COLLECTED_QUERY_LIMIT = COLLECTED_MAX_DOCUMENTS + 1;
const CACHE_TTL_MS = 60_000;
// Notas de entrega pendientes de facturar. Son pocas (hoy ~1.000 en total),
// pero el tope de seguridad evita una consulta sin límite si Profit cambia.
const MAX_PENDING_NOTES = 20_000;
const PENDING_NOTES_QUERY_LIMIT = MAX_PENDING_NOTES + 1;

const PROFIT_RECEIVABLES_DOCS_SQL = `
SELECT TOP (${QUERY_LIMIT}) /* nexo:receivables_docs */
  RTRIM(cc.co_cli) AS co_cli,
  RTRIM(ISNULL(c.cli_des, '')) AS cli_des,
  RTRIM(ISNULL(cc.co_ven, '')) AS co_ven,
  RTRIM(ISNULL(v.ven_des, '')) AS ven_des,
  RTRIM(ISNULL(c.co_ven, '')) AS co_ven_cartera,
  RTRIM(ISNULL(vc.ven_des, '')) AS ven_des_cartera,
  RTRIM(ISNULL(cc.tipo_doc, '')) AS tipo_doc,
  cc.nro_doc,
  cc.fec_emis,
  cc.fec_venc,
  DATEDIFF(DAY, cc.fec_venc, CAST(GETDATE() AS date)) AS dias_venc,
  cc.monto_net,
  cc.saldo,
  cc.tasa,
  RTRIM(ISNULL(c.tipo, '')) AS tipo_cli,
  RTRIM(ISNULL(tc.des_tipo, '')) AS tipo_des,
  RTRIM(ISNULL(c.co_zon, '')) AS co_zon,
  RTRIM(ISNULL(z.zon_des, '')) AS zona_des,
  RTRIM(ISNULL(c.co_seg, '')) AS co_seg,
  RTRIM(ISNULL(s.seg_des, '')) AS seg_des,
  c.mont_cre,
  c.plaz_pag,
  SYSUTCDATETIME() AS as_of
FROM dbo.docum_cc AS cc
INNER JOIN dbo.clientes AS c ON c.co_cli = cc.co_cli
LEFT JOIN dbo.vendedor AS v ON v.co_ven = cc.co_ven
LEFT JOIN dbo.vendedor AS vc ON vc.co_ven = c.co_ven
LEFT JOIN dbo.tipo_cli AS tc ON tc.tip_cli = c.tipo
LEFT JOIN dbo.zona AS z ON z.co_zon = c.co_zon
LEFT JOIN dbo.segmento AS s ON s.co_seg = c.co_seg
WHERE cc.anulado = 0
  AND cc.saldo > 0
ORDER BY cc.fec_emis DESC, cc.co_cli, cc.tipo_doc, cc.nro_doc
`;

// Notas de entrega pendientes de facturar (`not_ent.status = '0'`). Se suman
// a la cartera con tipo `N/E` porque se convertirán en facturas; su
// vencimiento se calcula con los días de crédito del cliente porque Profit
// deja `not_ent.fec_venc` igual a la emisión.
const PROFIT_RECEIVABLES_PENDING_NOTES_SQL = `
SELECT TOP (${PENDING_NOTES_QUERY_LIMIT}) /* nexo:receivables_pending_notes */
  RTRIM(n.co_cli) AS co_cli,
  RTRIM(ISNULL(c.cli_des, '')) AS cli_des,
  RTRIM(ISNULL(n.co_ven, '')) AS co_ven,
  RTRIM(ISNULL(v.ven_des, '')) AS ven_des,
  RTRIM(ISNULL(c.co_ven, '')) AS co_ven_cartera,
  RTRIM(ISNULL(vc.ven_des, '')) AS ven_des_cartera,
  'N/E' AS tipo_doc,
  n.fact_num AS nro_doc,
  n.fec_emis,
  ${noteDueDate('n', 'c')} AS fec_venc,
  DATEDIFF(DAY, ${noteDueDate('n', 'c')}, CAST(GETDATE() AS date)) AS dias_venc,
  n.tot_neto AS monto_net,
  n.tot_neto AS saldo,
  n.tasa,
  RTRIM(ISNULL(c.tipo, '')) AS tipo_cli,
  RTRIM(ISNULL(tc.des_tipo, '')) AS tipo_des,
  RTRIM(ISNULL(c.co_zon, '')) AS co_zon,
  RTRIM(ISNULL(z.zon_des, '')) AS zona_des,
  RTRIM(ISNULL(c.co_seg, '')) AS co_seg,
  RTRIM(ISNULL(s.seg_des, '')) AS seg_des,
  c.mont_cre,
  c.plaz_pag,
  SYSUTCDATETIME() AS as_of
FROM dbo.not_ent AS n
INNER JOIN dbo.clientes AS c ON c.co_cli = n.co_cli
LEFT JOIN dbo.vendedor AS v ON v.co_ven = n.co_ven
LEFT JOIN dbo.vendedor AS vc ON vc.co_ven = c.co_ven
LEFT JOIN dbo.tipo_cli AS tc ON tc.tip_cli = c.tipo
LEFT JOIN dbo.zona AS z ON z.co_zon = c.co_zon
LEFT JOIN dbo.segmento AS s ON s.co_seg = c.co_seg
WHERE ${pendingNoteFilter('n')}
ORDER BY n.fec_emis DESC, n.fact_num DESC
`;

// Último abono y cobranza por cliente en dos ventanas: 90 días y 12 meses.
// Los recibos pueden traer montos en US$ (expresados en Bs con su tasa) y en
// Bs; solo se cuentan las aplicaciones a facturas, no los adelantos ni los
// ajustes. La cobranza usa los recibos en US$/USD de Profit: los montos en Bs
// de esos recibos son nativos y la conversión a USD usa la tasa del recibo.
// El cobrado a tiempo compara la fecha del recibo con el vencimiento que
// Profit copia en `reng_cob`; la ventana y el numerador son los mismos para
// que el porcentaje sea consistente.
const PROFIT_RECEIVABLES_PAYMENTS_SQL = `
SELECT /* nexo:receivables_payments */
  RTRIM(c.co_cli) AS co_cli,
  MAX(c.fec_cob) AS ultimo_pago,
  DATEDIFF(DAY, MAX(c.fec_cob), CAST(GETDATE() AS date)) AS dias_sin_pago,
  SUM(CASE WHEN (rc.moneda LIKE 'US$%' OR rc.moneda LIKE 'USD%')
    AND c.fec_cob >= DATEADD(DAY, -90, CAST(GETDATE() AS date))
    THEN rc.mont_cob ELSE 0 END) AS cobrado_90_bs,
  SUM(CASE WHEN (rc.moneda LIKE 'US$%' OR rc.moneda LIKE 'USD%')
    AND rc.tasa > 0
    AND c.fec_cob >= DATEADD(DAY, -90, CAST(GETDATE() AS date))
    THEN rc.mont_cob / NULLIF(rc.tasa, 0) ELSE 0 END) AS cobrado_90_usd,
  SUM(CASE WHEN (rc.moneda LIKE 'US$%' OR rc.moneda LIKE 'USD%')
    AND c.fec_cob >= DATEADD(MONTH, -12, CAST(GETDATE() AS date))
    THEN rc.mont_cob ELSE 0 END) AS cobrado_12m_bs,
  SUM(CASE WHEN (rc.moneda LIKE 'US$%' OR rc.moneda LIKE 'USD%')
    AND rc.tasa > 0
    AND c.fec_cob >= DATEADD(MONTH, -12, CAST(GETDATE() AS date))
    THEN rc.mont_cob / NULLIF(rc.tasa, 0) ELSE 0 END) AS cobrado_12m_usd,
  SUM(CASE WHEN (rc.moneda LIKE 'US$%' OR rc.moneda LIKE 'USD%')
    AND rc.fec_venc IS NOT NULL
    AND rc.fec_venc > '1990-01-01'
    AND c.fec_cob >= DATEADD(MONTH, -12, CAST(GETDATE() AS date))
    AND c.fec_cob <= rc.fec_venc
    THEN rc.mont_cob ELSE 0 END) AS cobrado_12m_a_tiempo_bs,
  SUM(CASE WHEN (rc.moneda LIKE 'US$%' OR rc.moneda LIKE 'USD%')
    AND rc.tasa > 0
    AND rc.fec_venc IS NOT NULL
    AND rc.fec_venc > '1990-01-01'
    AND c.fec_cob >= DATEADD(MONTH, -12, CAST(GETDATE() AS date))
    AND c.fec_cob <= rc.fec_venc
    THEN rc.mont_cob / NULLIF(rc.tasa, 0) ELSE 0 END) AS cobrado_12m_a_tiempo_usd,
  SUM(CASE WHEN (rc.moneda LIKE 'US$%' OR rc.moneda LIKE 'USD%')
    AND c.fec_cob >= DATEADD(MONTH, -12, CAST(GETDATE() AS date))
    THEN 1 ELSE 0 END) AS pagos_12m,
  SUM(CASE WHEN (rc.moneda LIKE 'US$%' OR rc.moneda LIKE 'USD%')
    AND rc.fec_venc IS NOT NULL
    AND rc.fec_venc > '1990-01-01'
    AND c.fec_cob >= DATEADD(MONTH, -12, CAST(GETDATE() AS date))
    AND c.fec_cob <= rc.fec_venc
    THEN 1 ELSE 0 END) AS pagos_12m_a_tiempo
FROM dbo.cobros AS c
INNER JOIN dbo.reng_cob AS rc ON rc.cob_num = c.cob_num
WHERE c.anulado = 0
  AND rc.mont_cob > 0
  AND rc.tp_doc_cob IN ('FACT', 'N/DB', 'AJPM', 'GIRO')
GROUP BY RTRIM(c.co_cli)
`;

// Reparto de la cobranza de 12 meses por atraso al pagar. Usa la fecha del
// recibo contra el vencimiento que Profit copia en `reng_cob`: a tiempo
// (incluye pagos adelantados), 1–30, 31–60, 61–90, 91–120, 121–150 y +150.
// Las aplicaciones sin vencimiento válido no se pueden clasificar y quedan
// fuera del reparto. Las sumas se devuelven en Bs nativos y en USD con la tasa
// del recibo, igual que la cobranza por cliente.
const PROFIT_RECEIVABLES_PAYMENT_AGING_SQL = `
SELECT /* nexo:receivables_payments_aging */
  CASE
    WHEN c.fec_cob <= rc.fec_venc THEN 'POR_VENCER'
    WHEN DATEDIFF(DAY, rc.fec_venc, c.fec_cob) <= 30 THEN 'D1_30'
    WHEN DATEDIFF(DAY, rc.fec_venc, c.fec_cob) <= 60 THEN 'D31_60'
    WHEN DATEDIFF(DAY, rc.fec_venc, c.fec_cob) <= 90 THEN 'D61_90'
    WHEN DATEDIFF(DAY, rc.fec_venc, c.fec_cob) <= 120 THEN 'D91_120'
    WHEN DATEDIFF(DAY, rc.fec_venc, c.fec_cob) <= 150 THEN 'D121_150'
    ELSE 'D150_DESDE_2025'
  END AS tramo,
  SUM(rc.mont_cob) AS monto_bs,
  SUM(CASE WHEN rc.tasa > 0 THEN rc.mont_cob / NULLIF(rc.tasa, 0) ELSE 0 END) AS monto_usd,
  COUNT(*) AS pagos
FROM dbo.cobros AS c
INNER JOIN dbo.reng_cob AS rc ON rc.cob_num = c.cob_num
WHERE c.anulado = 0
  AND rc.mont_cob > 0
  AND rc.tp_doc_cob IN ('FACT', 'N/DB', 'AJPM', 'GIRO')
  AND (rc.moneda LIKE 'US$%' OR rc.moneda LIKE 'USD%')
  AND rc.fec_venc IS NOT NULL
  AND rc.fec_venc > '1990-01-01'
  AND c.fec_cob IS NOT NULL
  AND c.fec_cob >= DATEADD(MONTH, -12, CAST(GETDATE() AS date))
GROUP BY
  CASE
    WHEN c.fec_cob <= rc.fec_venc THEN 'POR_VENCER'
    WHEN DATEDIFF(DAY, rc.fec_venc, c.fec_cob) <= 30 THEN 'D1_30'
    WHEN DATEDIFF(DAY, rc.fec_venc, c.fec_cob) <= 60 THEN 'D31_60'
    WHEN DATEDIFF(DAY, rc.fec_venc, c.fec_cob) <= 90 THEN 'D61_90'
    WHEN DATEDIFF(DAY, rc.fec_venc, c.fec_cob) <= 120 THEN 'D91_120'
    WHEN DATEDIFF(DAY, rc.fec_venc, c.fec_cob) <= 150 THEN 'D121_150'
    ELSE 'D150_DESDE_2025'
  END
`;

// Detalle de cobros del año en curso para la vista «Cobrado» del switch en Cartera.
// Cada renglón aplicado a una factura (FACT, N/DB, AJPM, GIRO) viaja con los
// días de atraso al momento de cobrarse (`fec_cob - fec_venc`), si fue cobrado
// hoy y su monto en Bs / tasa para convertir a USD.
const PROFIT_RECEIVABLES_COLLECTED_DOCS_SQL = `
SELECT TOP (${COLLECTED_QUERY_LIMIT}) /* nexo:receivables_collected_docs */
  RTRIM(c.co_cli) AS co_cli,
  RTRIM(ISNULL(cl.cli_des, '')) AS cli_des,
  RTRIM(ISNULL(c.co_ven, '')) AS co_ven,
  RTRIM(ISNULL(v.ven_des, '')) AS ven_des,
  RTRIM(ISNULL(cl.co_ven, '')) AS co_ven_cartera,
  RTRIM(ISNULL(vc.ven_des, '')) AS ven_des_cartera,
  RTRIM(ISNULL(rc.tp_doc_cob, '')) AS tipo_doc,
  rc.doc_num AS nro_doc,
  c.cob_num AS cob_num,
  rc.fec_emis,
  rc.fec_venc,
  c.fec_cob,
  CASE
    WHEN rc.fec_venc IS NULL OR rc.fec_venc <= '1990-01-01' THEN NULL
    ELSE DATEDIFF(DAY, rc.fec_venc, c.fec_cob)
  END AS dias_venc,
  CASE
    WHEN CAST(c.fec_cob AS date) = CAST(GETDATE() AS date) THEN 1
    ELSE 0
  END AS cobrado_hoy,
  ISNULL(rc.neto, rc.mont_cob) AS monto_net,
  rc.mont_cob AS saldo,
  rc.tasa,
  RTRIM(ISNULL(cl.tipo, '')) AS tipo_cli,
  RTRIM(ISNULL(tc.des_tipo, '')) AS tipo_des,
  RTRIM(ISNULL(cl.co_zon, '')) AS co_zon,
  RTRIM(ISNULL(z.zon_des, '')) AS zona_des,
  RTRIM(ISNULL(cl.co_seg, '')) AS co_seg,
  RTRIM(ISNULL(s.seg_des, '')) AS seg_des,
  cl.mont_cre,
  cl.plaz_pag,
  SYSUTCDATETIME() AS as_of
FROM dbo.cobros AS c
INNER JOIN dbo.reng_cob AS rc ON rc.cob_num = c.cob_num
INNER JOIN dbo.clientes AS cl ON cl.co_cli = c.co_cli
LEFT JOIN dbo.vendedor AS v ON v.co_ven = c.co_ven
LEFT JOIN dbo.vendedor AS vc ON vc.co_ven = cl.co_ven
LEFT JOIN dbo.tipo_cli AS tc ON tc.tip_cli = cl.tipo
LEFT JOIN dbo.zona AS z ON z.co_zon = cl.co_zon
LEFT JOIN dbo.segmento AS s ON s.co_seg = cl.co_seg
WHERE c.anulado = 0
  AND rc.mont_cob > 0
  AND rc.tp_doc_cob IN ('FACT', 'N/DB', 'AJPM', 'GIRO')
  AND (rc.moneda LIKE 'US$%' OR rc.moneda LIKE 'USD%')
  AND c.fec_cob IS NOT NULL
  AND c.fec_cob >= DATEFROMPARTS(YEAR(GETDATE()), 1, 1)
ORDER BY c.fec_cob DESC, c.co_cli, rc.tp_doc_cob, rc.doc_num
`;

interface Snapshot {
  docs: ReceivablesDoc[];
  collectedDocs: ReceivablesDoc[];
  collectedTruncated: boolean;
  payments: PaymentMap;
  paymentAging: Record<string, unknown>[] | null;
  asOf: string;
  truncated: boolean;
  notesAvailable: boolean;
  notesCount: number;
  notesTruncated: boolean;
  loadedAt: number;
}

function isoDate(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

@Injectable()
export class ReceivablesService {
  private readonly logger = new Logger(ReceivablesService.name);
  private snapshot: Snapshot | null = null;
  private loading: Promise<Snapshot> | null = null;

  constructor(@Inject(PROFIT_ADAPTER) private readonly profit: ProfitAdapter) {}

  async report(query: ReceivablesQuery): Promise<ReceivablesResponse> {
    const snapshot = await this.getSnapshot(query.refresh === true);
    const vista = query.vista ?? 'por_cobrar';
    const isCollectedView = vista === 'cobrado';
    const currency: ReceivablesCurrency = query.moneda ?? 'USD';
    const solVencido = query.soloVencido === true;
    const incluirAFavor = query.incluirAFavor === true;

    const baseDocs = isCollectedView ? snapshot.collectedDocs : snapshot.docs;
    const filtered = filterDocs(baseDocs, {
      q: query.q,
      vendedor: query.vendedor,
      tipoCliente: query.tipoCliente,
      zona: query.zona,
      tipoDoc: query.tipoDoc,
      desde: query.desde,
      hasta: query.hasta,
      soloVencido: solVencido,
    });

    let openDebtByClient: Map<string, number> | undefined;
    if (isCollectedView) {
      openDebtByClient = new Map<string, number>();
      for (const doc of snapshot.docs) {
        if (doc.esCredito) continue;
        const amount = currency === 'USD' ? doc.saldoUsd ?? 0 : doc.saldoBs;
        openDebtByClient.set(
          doc.clienteCodigo,
          (openDebtByClient.get(doc.clienteCodigo) ?? 0) + amount,
        );
      }
    }

    const result = aggregate(filtered, snapshot.payments, currency, {
      isCollectedView,
      openDebtByClient,
    });
    // Un tipo de documento explícito siempre se lista: el filtro ya restringe
    // a ese tipo, así que ocultar sus créditos (ADEL, N/CR) dejaría la tabla
    // vacía aunque el usuario los haya pedido.
    const documentos = documentsForOutput(filtered, currency, incluirAFavor || Boolean(query.tipoDoc));

    return {
      asOf: snapshot.asOf,
      generatedAt: new Date().toISOString(),
      moneda: currency,
      source: this.profit.dialect === 'mssql' ? 'profit' : 'fixtures',
      filtros: {
        vista,
        moneda: currency,
        q: query.q ?? '',
        vendedor: query.vendedor ?? '',
        tipoCliente: query.tipoCliente ?? '',
        zona: query.zona ?? '',
        tipoDoc: query.tipoDoc ?? '',
        desde: query.desde ?? null,
        hasta: query.hasta ?? null,
        soloVencido: solVencido,
        incluirAFavor,
      },
      totals: result.totals,
      buckets: result.buckets,
      cobranzaBuckets:
        snapshot.paymentAging === null
          ? null
          : mapPaymentAging(snapshot.paymentAging, currency),
      risk: result.risk,
      quality: {
        sinTasa: result.totals.sinTasa,
        sinVencimiento: result.totals.sinVencimiento,
        truncado: isCollectedView ? snapshot.collectedTruncated : snapshot.truncated,
        notasIncluidas: !isCollectedView && snapshot.notesAvailable,
        notasDocumentos: isCollectedView
          ? 0
          : filtered.filter((doc) => doc.tipoDoc === 'N/E').length,
        notasTruncadas: snapshot.notesTruncated,
      },
      clientes: result.clientes,
      documentos,
      opciones: optionsFromDocs(baseDocs),
    };
  }

  private async getSnapshot(refresh: boolean): Promise<Snapshot> {
    const now = Date.now();
    if (!refresh && this.snapshot && now - this.snapshot.loadedAt < CACHE_TTL_MS) {
      return this.snapshot;
    }
    if (this.loading) return this.loading;

    this.loading = this.loadSnapshot()
      .then((snapshot) => {
        this.snapshot = snapshot;
        return snapshot;
      })
      .finally(() => {
        this.loading = null;
      });
    return this.loading;
  }

  private async loadSnapshot(): Promise<Snapshot> {
    let rawDocs: Record<string, unknown>[];
    try {
      rawDocs = await this.profit.selectQuery(PROFIT_RECEIVABLES_DOCS_SQL, QUERY_LIMIT);
    } catch (error) {
      this.logger.error(
        `No se pudo leer la cartera en Profit: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new ServiceUnavailableException('No se pudo consultar la cartera en Profit.');
    }

    let rawPayments: Record<string, unknown>[] = [];
    try {
      rawPayments = await this.profit.selectQuery(PROFIT_RECEIVABLES_PAYMENTS_SQL, QUERY_LIMIT);
    } catch (error) {
      // La cobranza es complementaria: si falla, la cartera sigue siendo útil.
      this.logger.warn(
        `No se pudo leer la cobranza en Profit: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    // Notas de entrega pendientes de facturar: se suman a la cartera como
    // deuda (`N/E`). Si la consulta falla, la CxC sigue siendo válida y la UI
    // avisa que las notas no están incluidas.
    let rawNotes: Record<string, unknown>[] = [];
    let notesAvailable = true;
    try {
      rawNotes = await this.profit.selectQuery(
        PROFIT_RECEIVABLES_PENDING_NOTES_SQL,
        PENDING_NOTES_QUERY_LIMIT,
      );
    } catch (error) {
      notesAvailable = false;
      this.logger.warn(
        `No se pudieron leer las notas pendientes de facturar en Profit: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
    const notesTruncated = rawNotes.length > MAX_PENDING_NOTES;
    const noteRows = notesTruncated ? rawNotes.slice(0, MAX_PENDING_NOTES) : rawNotes;

    let rawPaymentAging: Record<string, unknown>[] | null = null;
    try {
      rawPaymentAging = await this.profit.selectQuery(
        PROFIT_RECEIVABLES_PAYMENT_AGING_SQL,
        QUERY_LIMIT,
      );
    } catch (error) {
      // La segunda barra de la card informará que no pudo leer el reparto.
      this.logger.warn(
        `No se pudo leer el reparto de cobranza en Profit: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    let rawCollectedDocs: Record<string, unknown>[] = [];
    try {
      rawCollectedDocs = await this.profit.selectQuery(
        PROFIT_RECEIVABLES_COLLECTED_DOCS_SQL,
        COLLECTED_QUERY_LIMIT,
      );
    } catch (error) {
      this.logger.warn(
        `No se pudo leer el detalle de cobros en Profit: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    const docs = [...rawDocs.map((row) => mapRawDoc(row)), ...noteRows.map((row) => mapRawDoc(row))];
    const collectedDocs = rawCollectedDocs.map((row) => mapRawDoc(row));
    const truncated = rawDocs.length > MAX_DOCUMENTS;
    const collectedTruncated = rawCollectedDocs.length > COLLECTED_MAX_DOCUMENTS;
    const asOf =
      isoDate(rawDocs[0]?.as_of ?? rawNotes[0]?.as_of) ?? new Date().toISOString();

    return {
      docs,
      collectedDocs,
      collectedTruncated,
      payments: mapPayments(rawPayments),
      paymentAging: rawPaymentAging,
      asOf,
      truncated,
      notesAvailable,
      notesCount: noteRows.length,
      notesTruncated,
      loadedAt: Date.now(),
    };
  }
}
