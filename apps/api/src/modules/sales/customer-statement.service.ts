import { BadRequestException, Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import {
  CustomerStatement,
  CustomerStatementCurrency,
  CustomerStatementQuery,
  CustomerStatementRow,
  CustomerStatementSummary,
  CustomerStatementSummaryResponse,
  CustomerStatementTotals,
} from '@nexo/contracts';
import { PrismaService } from '../../common/prisma.module';
import { noteDueDate, pendingNoteFilter } from '../../common/profit/pending-notes';
import { ProfitAdapter, PROFIT_ADAPTER } from '../sync/profit.adapter';
import { normalizeCustomerCode } from './customer-code';

// ============================================================
// Estado de cuenta por cliente (cartera de Profit, solo lectura).
//
// Fuente: `dbo.docum_cc` + `dbo.clientes`. La vista
// `dbo.Documentos_Pendientes` es la referencia de Profit para los saldos en
// USD (anulado = 0, saldo > 0, conversión monto_net / tasa y signo negativo
// para adelantos/notas de crédito), pero no expone `fec_venc`; por eso la
// consulta va directo a `docum_cc` y reproduce la misma fórmula.
//
// `clientes.saldo` NO se usa: en la base real puede quedar en 0 aunque el
// cliente tenga facturas pendientes. El saldo del estado de cuenta se calcula
// sumando los documentos listados.
//
// Nunca escribe en Profit: el adaptador solo acepta SELECT y bindea el código
// del cliente como parámetro.
// ============================================================

const MAX_DOCUMENTS = 1000;
const QUERY_LIMIT = MAX_DOCUMENTS + 1;
// Tope de presentación de notas pendientes. Los totales se calculan con las
// filas leídas (el cliente con más notas pendientes hoy tiene 73), así que el
// recorte solo puede darse en un caso patológico y la UI lo avisa.
const MAX_PENDING_NOTES = 500;
const PENDING_NOTES_QUERY_LIMIT = MAX_PENDING_NOTES + 1;

// Cartera de Pedidos: una sola consulta agregada para toda la lista. El tope
// evita que un cliente con cientos de cuentas genere un IN gigantesco.
const MAX_SUMMARY_CLIENTS = 200;

// Documentos que Profit considera débito; el resto (ADEL, N/CR, …) resta.
// `N/E` (nota pendiente) se agrega sintética y siempre es débito.
const DEBIT_DOCS = new Set(['FACT', 'N/DB', 'AJPM', 'GIRO', 'N/E']);

// `TOP` + `ORDER BY` dentro de la tabla derivada permite que el adaptador
// aplique su propio TOP sin romper la consulta. Se piden 1001 para detectar
// si la lista quedó recortada.
const PROFIT_STATEMENT_SQL = `
SELECT TOP (${QUERY_LIMIT})
  RTRIM(cc.co_cli) AS co_cli,
  RTRIM(c.cli_des) AS cli_des,
  c.mont_cre AS limite_credito,
  c.plaz_pag AS plazo_pago,
  RTRIM(cc.tipo_doc) AS tipo_doc,
  cc.nro_doc,
  cc.fec_emis,
  cc.fec_venc,
  DATEDIFF(DAY, cc.fec_venc, GETDATE()) AS dias_venc,
  CASE WHEN @moneda = 'USD' THEN ROUND(cc.monto_net / NULLIF(cc.tasa, 0), 2) ELSE cc.monto_net END AS monto,
  CASE WHEN @moneda = 'USD' THEN ROUND(cc.saldo / NULLIF(cc.tasa, 0), 2) ELSE cc.saldo END AS saldo,
  CASE WHEN RTRIM(cc.tipo_doc) IN ('FACT', 'N/DB', 'AJPM', 'GIRO') THEN 1 ELSE -1 END AS signo,
  SYSUTCDATETIME() AS as_of
FROM dbo.docum_cc AS cc
INNER JOIN dbo.clientes AS c ON c.co_cli = cc.co_cli
WHERE RTRIM(cc.co_cli) = @co_cli
  AND cc.anulado = 0
  AND (@incluir_saldados = 1 OR cc.saldo > 0)
ORDER BY cc.fec_emis DESC, cc.tipo_doc, cc.nro_doc
`;

// Cabecera del cliente: garantiza nombre y límite aunque no haya documentos
// pendientes (con el filtro de «Documentos pendientes» la lista puede venir
// vacía y el límite no debe quedar en «sin dato»).
const PROFIT_CLIENT_SQL = `
SELECT /* nexo:statement_client */
  RTRIM(c.co_cli) AS co_cli,
  RTRIM(c.cli_des) AS cli_des,
  c.mont_cre AS limite_credito,
  c.plaz_pag AS plazo_pago,
  SYSUTCDATETIME() AS as_of
FROM dbo.clientes AS c
WHERE RTRIM(c.co_cli) = @co_cli
`;

// Notas de entrega pendientes de facturar. Se suman a la cuenta porque se
// convertirán en facturas; el detalle se muestra como tipo `N/E`.
const PROFIT_STATEMENT_NOTES_SQL = `
SELECT TOP (${PENDING_NOTES_QUERY_LIMIT}) /* nexo:statement_notes */
  n.fact_num,
  n.fec_emis,
  ${noteDueDate('n', 'c')} AS fec_venc,
  DATEDIFF(DAY, ${noteDueDate('n', 'c')}, CAST(GETDATE() AS date)) AS dias_venc,
  CASE WHEN @moneda = 'USD'
       THEN ROUND(n.tot_neto / NULLIF(n.tasa, 0), 2)
       ELSE ROUND(n.tot_neto, 2) END AS monto,
  SYSUTCDATETIME() AS as_of
FROM dbo.not_ent AS n
INNER JOIN dbo.clientes AS c ON c.co_cli = n.co_cli
WHERE RTRIM(n.co_cli) = @co_cli
  AND ${pendingNoteFilter('n')}
ORDER BY n.fec_emis DESC, n.fact_num DESC
`;

function normalizeCodes(value: string): string[] {
  const codes = [
    ...new Set(
      String(value ?? '')
        .split(',')
        .map((code) => code.trim())
        .filter(Boolean),
    ),
  ].map(normalizeCustomerCode);
  if (codes.length === 0) throw new BadRequestException('Indica al menos un cliente');
  if (codes.length > MAX_SUMMARY_CLIENTS) {
    throw new BadRequestException(`Máximo ${MAX_SUMMARY_CLIENTS} clientes por consulta`);
  }
  return codes;
}

// Agregado de cartera por cliente. `clientes` va a la izquierda para que un
// cliente sin documentos también devuelva su límite de crédito (saldo 0).
// Los códigos viajan como parámetros (@co_cli_0, @co_cli_1, …), nunca
// interpolados: solo los marcadores los genera la app.
const SUMMARY_AMOUNT =
  "CASE WHEN @moneda = 'USD' THEN ROUND(cc.saldo / NULLIF(cc.tasa, 0), 2) ELSE cc.saldo END";
const SUMMARY_IS_DEBIT = "RTRIM(cc.tipo_doc) IN ('FACT', 'N/DB', 'AJPM', 'GIRO')";
const SUMMARY_IS_OVERDUE = `${SUMMARY_IS_DEBIT} AND cc.fec_venc IS NOT NULL AND DATEDIFF(DAY, cc.fec_venc, GETDATE()) > 0`;

function summarySql(codes: string[]): string {
  const placeholders = codes.map((_, index) => `@co_cli_${index}`).join(', ');
  return `
SELECT /* cartera_resumen */
  RTRIM(c.co_cli) AS co_cli,
  RTRIM(MAX(c.cli_des)) AS cli_des,
  MAX(c.mont_cre) AS limite_credito,
  MAX(c.plaz_pag) AS plazo_pago,
  SUM(CASE WHEN ${SUMMARY_IS_DEBIT} THEN 1 ELSE -1 END * ISNULL(${SUMMARY_AMOUNT}, 0)) AS saldo,
  SUM(CASE WHEN ${SUMMARY_IS_OVERDUE} THEN ISNULL(${SUMMARY_AMOUNT}, 0) ELSE 0 END) AS saldo_vencido,
  SUM(CASE WHEN ${SUMMARY_IS_DEBIT} THEN 0 ELSE ISNULL(${SUMMARY_AMOUNT}, 0) END) AS credito,
  COUNT(cc.nro_doc) AS documentos,
  SUM(CASE WHEN ${SUMMARY_IS_OVERDUE} THEN 1 ELSE 0 END) AS vencidos,
  MAX(SYSUTCDATETIME()) AS as_of
FROM dbo.clientes AS c
LEFT JOIN dbo.docum_cc AS cc
  ON cc.co_cli = c.co_cli
  AND cc.anulado = 0
  AND cc.saldo > 0
WHERE RTRIM(c.co_cli) IN (${placeholders})
GROUP BY RTRIM(c.co_cli)
`;
}

// Notas pendientes por cliente para la cartera de Pedidos. Consulta separada
// del agregado de CxC: un JOIN multiplicaría las filas de `docum_cc` y
// corrompería los saldos.
function notesSummarySql(codes: string[]): string {
  const placeholders = codes.map((_, index) => `@n_co_cli_${index}`).join(', ');
  return `
SELECT /* cartera_notas */
  RTRIM(n.co_cli) AS co_cli,
  COUNT(*) AS notas,
  SUM(ISNULL(CASE WHEN @moneda = 'USD'
                  THEN ROUND(n.tot_neto / NULLIF(n.tasa, 0), 2)
                  ELSE n.tot_neto END, 0)) AS monto,
  MAX(SYSUTCDATETIME()) AS as_of
FROM dbo.not_ent AS n
WHERE RTRIM(n.co_cli) IN (${placeholders})
  AND ${pendingNoteFilter('n')}
GROUP BY RTRIM(n.co_cli)
`;
}

function text(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function integerOrNull(value: unknown): number | null {
  const n = numberOrNull(value);
  return n === null ? null : Math.trunc(n);
}

function isoDate(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function round2(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  // Evita exponer -0 cuando los créditos igualan exactamente los débitos.
  return Object.is(rounded, -0) ? 0 : rounded;
}

@Injectable()
export class CustomerStatementService {
  private readonly logger = new Logger(CustomerStatementService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(PROFIT_ADAPTER) private readonly profit: ProfitAdapter,
  ) {}

  // Resumen de cartera para la tabla de Pedidos: una sola consulta agregada
  // para todos los clientes visibles (saldo, vencido y límite de crédito).
  async summaries(
    codesRaw: string,
    query: { moneda?: CustomerStatementCurrency } = {},
  ): Promise<CustomerStatementSummaryResponse> {
    const codes = normalizeCodes(codesRaw);
    const currency: CustomerStatementCurrency = query.moneda ?? 'USD';

    const params: Record<string, unknown> = { moneda: currency };
    const noteParams: Record<string, unknown> = { moneda: currency };
    codes.forEach((code, index) => {
      params[`co_cli_${index}`] = code;
      noteParams[`n_co_cli_${index}`] = code;
    });

    const [docsRes, notesRes] = await Promise.allSettled([
      this.profit.selectQuery(summarySql(codes), codes.length + 1, params),
      this.profit.selectQuery(notesSummarySql(codes), codes.length + 1, noteParams),
    ]);

    if (docsRes.status === 'rejected') {
      this.logger.error(
        `No se pudo consultar la cartera agrupada en Profit: ${
          docsRes.reason instanceof Error ? docsRes.reason.message : String(docsRes.reason)
        }`,
      );
      throw new ServiceUnavailableException('No se pudo consultar la cartera de los clientes en Profit.');
    }

    const notesOk = notesRes.status === 'fulfilled';
    if (!notesOk) {
      this.logger.warn(
        `No se pudieron leer las notas pendientes de la cartera en Profit: ${
          notesRes.reason instanceof Error ? notesRes.reason.message : String(notesRes.reason)
        }`,
      );
    }

    const notesByCode = new Map<string, { monto: number; notas: number }>();
    for (const raw of notesOk ? notesRes.value : []) {
      const code = text(raw.co_cli).toUpperCase();
      if (!code) continue;
      notesByCode.set(code, {
        monto: numberOrNull(raw.monto) ?? 0,
        notas: integerOrNull(raw.notas) ?? 0,
      });
    }

    const rawRows = docsRes.value;
    const items: CustomerStatementSummary[] = rawRows.map((raw) => {
      const code = text(raw.co_cli).toUpperCase();
      const saldo = round2(numberOrNull(raw.saldo) ?? 0);
      const notes = notesByCode.get(code);
      const saldoNotas = round2(notes?.monto ?? 0);
      return {
        code,
        name: text(raw.cli_des) || code,
        saldo,
        saldoNotas,
        saldoTotal: round2(saldo + saldoNotas),
        saldoVencido: round2(numberOrNull(raw.saldo_vencido) ?? 0),
        credito: round2(numberOrNull(raw.credito) ?? 0),
        limiteCredito: numberOrNull(raw.limite_credito),
        plazoPago: integerOrNull(raw.plazo_pago),
        documentos: integerOrNull(raw.documentos) ?? 0,
        notasDocumentos: notes?.notas ?? 0,
        vencidos: integerOrNull(raw.vencidos) ?? 0,
      };
    });

    // Conserva el orden en que la cartera pidió los clientes (el mapa del
    // frontend no depende de esto, pero la respuesta queda determinista).
    const order = new Map(codes.map((code, index) => [code, index]));
    items.sort((a, b) => (order.get(a.code) ?? 9999) - (order.get(b.code) ?? 9999));

    return {
      items,
      asOf: isoDate(rawRows[0]?.as_of) ?? new Date().toISOString(),
      moneda: currency,
      notasDisponibles: notesOk,
      source: this.profit.dialect === 'mssql' ? 'profit' : 'fixtures',
    };
  }

  async statement(codeRaw: string, query: CustomerStatementQuery = {}): Promise<CustomerStatement> {
    const code = normalizeCustomerCode(codeRaw);
    const includeSettled = query.incluirSaldados ?? false;
    const currency: CustomerStatementCurrency = query.moneda ?? 'USD';

    // El nombre/tipo/vendedor locales se usan como respaldo; la cartera manda
    // desde Profit. Un fallo de la BD local no debe impedir la consulta.
    let customer: { name: string; customerType: string | null; vendor: string | null } | null = null;
    try {
      customer = await this.prisma.customer.findUnique({
        where: { externalCode: code },
        select: { name: true, customerType: true, vendor: true },
      });
    } catch (error) {
      this.logger.warn(
        `No se pudo leer el cliente ${code} en la BD local: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    const [docsRes, notesRes, clientRes] = await Promise.allSettled([
      this.profit.selectQuery(PROFIT_STATEMENT_SQL, QUERY_LIMIT, {
        co_cli: code,
        incluir_saldados: includeSettled ? 1 : 0,
        moneda: currency,
      }),
      this.profit.selectQuery(PROFIT_STATEMENT_NOTES_SQL, PENDING_NOTES_QUERY_LIMIT, {
        co_cli: code,
        moneda: currency,
      }),
      this.profit.selectQuery(PROFIT_CLIENT_SQL, 1, { co_cli: code }),
    ]);

    if (docsRes.status === 'rejected') {
      this.logger.error(
        `No se pudo consultar la cartera de ${code} en Profit: ${
          docsRes.reason instanceof Error ? docsRes.reason.message : String(docsRes.reason)
        }`,
      );
      throw new ServiceUnavailableException('No se pudo consultar la cartera del cliente en Profit.');
    }

    const notesOk = notesRes.status === 'fulfilled';
    if (!notesOk) {
      this.logger.warn(
        `No se pudieron leer las notas pendientes de ${code} en Profit: ${
          notesRes.reason instanceof Error ? notesRes.reason.message : String(notesRes.reason)
        }`,
      );
    }

    const clientRow = clientRes.status === 'fulfilled' ? clientRes.value[0] : undefined;

    const rawRows = docsRes.value;
    const rawNotes = notesOk ? notesRes.value : [];

    const truncated = rawRows.length > MAX_DOCUMENTS;
    const visible = truncated ? rawRows.slice(0, MAX_DOCUMENTS) : rawRows;

    const notasTruncadas = rawNotes.length > MAX_PENDING_NOTES;
    const visibleNotes = notasTruncadas ? rawNotes.slice(0, MAX_PENDING_NOTES) : rawNotes;

    const rows: CustomerStatementRow[] = [
      ...visible.map((raw) => {
        const tipoDoc = text(raw.tipo_doc);
        const rawSign = numberOrNull(raw.signo);
        const signo = rawSign === null ? (DEBIT_DOCS.has(tipoDoc) ? 1 : -1) : rawSign < 0 ? -1 : 1;
        const saldo = numberOrNull(raw.saldo);
        const montoNeto = numberOrNull(raw.monto);
        return {
          tipoDoc,
          origen: 'cxc' as const,
          nroDoc: integerOrNull(raw.nro_doc) ?? 0,
          fechaEmision: isoDate(raw.fec_emis),
          fechaVencimiento: isoDate(raw.fec_venc),
          diasVencimiento: integerOrNull(raw.dias_venc),
          saldo: saldo === null ? null : round2(saldo * signo),
          montoNeto: montoNeto === null ? null : round2(montoNeto * signo),
          esCredito: signo < 0,
        };
      }),
      ...visibleNotes.map((raw) => {
        const monto = numberOrNull(raw.monto);
        return {
          tipoDoc: 'N/E',
          origen: 'nota' as const,
          nroDoc: integerOrNull(raw.fact_num) ?? 0,
          fechaEmision: isoDate(raw.fec_emis),
          fechaVencimiento: isoDate(raw.fec_venc),
          diasVencimiento: integerOrNull(raw.dias_venc),
          saldo: monto === null ? null : round2(monto),
          montoNeto: monto === null ? null : round2(monto),
          esCredito: false,
        };
      }),
    ];

    // Profit muestra la lista por fecha ascendente; el TOP de la consulta va
    // descendente solo para conservar los documentos más recientes al recortar.
    rows.sort(
      (a, b) =>
        (a.fechaEmision ?? '').localeCompare(b.fechaEmision ?? '') ||
        a.tipoDoc.localeCompare(b.tipoDoc) ||
        a.nroDoc - b.nroDoc,
    );

    const totals: CustomerStatementTotals = {
      saldo: 0,
      saldoVencido: 0,
      credito: 0,
      documentos: 0,
      vencidos: 0,
      proximoVencimiento: null,
      notasPendientes: 0,
      notasVencidas: 0,
      notasCount: 0,
      saldoTotal: 0,
      saldoVencidoTotal: 0,
      documentosTotal: 0,
    };
    const upcoming: string[] = [];

    for (const row of rows) {
      const saldo = row.saldo ?? 0;
      const overdue = saldo > 0 && (row.diasVencimiento ?? 0) > 0;
      if (row.origen === 'nota') {
        totals.notasPendientes += saldo;
        totals.notasCount += 1;
        if (overdue) totals.notasVencidas += saldo;
      } else {
        totals.documentos += 1;
        totals.saldo += saldo;
        if (saldo < 0) totals.credito += Math.abs(saldo);
        if (overdue) {
          totals.saldoVencido += saldo;
          totals.vencidos += 1;
        }
      }
      if (saldo > 0 && row.diasVencimiento !== null && row.diasVencimiento <= 0 && row.fechaVencimiento) {
        upcoming.push(row.fechaVencimiento);
      }
    }

    totals.saldo = round2(totals.saldo);
    totals.saldoVencido = round2(totals.saldoVencido);
    totals.credito = round2(totals.credito);
    totals.notasPendientes = round2(totals.notasPendientes);
    totals.notasVencidas = round2(totals.notasVencidas);
    totals.saldoTotal = round2(totals.saldo + totals.notasPendientes);
    totals.saldoVencidoTotal = round2(totals.saldoVencido + totals.notasVencidas);
    totals.documentosTotal = totals.documentos + totals.notasCount;
    totals.proximoVencimiento = upcoming.sort()[0] ?? null;

    const liveName = text(rawRows[0]?.cli_des) || text(clientRow?.cli_des);
    const asOf = isoDate(rawRows[0]?.as_of ?? rawNotes[0]?.as_of) ?? new Date().toISOString();

    return {
      customer: {
        code,
        name: liveName || customer?.name?.trim() || code,
        customerType: customer?.customerType ?? null,
        vendor: customer?.vendor ?? null,
        limiteCredito: numberOrNull(clientRow?.limite_credito) ?? numberOrNull(rawRows[0]?.limite_credito),
        plazoPago: integerOrNull(clientRow?.plazo_pago) ?? integerOrNull(rawRows[0]?.plazo_pago),
      },
      rows,
      totals,
      asOf,
      moneda: currency,
      incluyeSaldados: includeSettled,
      truncated,
      notasDisponibles: notesOk,
      notasTruncadas,
      source: this.profit.dialect === 'mssql' ? 'profit' : 'fixtures',
    };
  }
}
