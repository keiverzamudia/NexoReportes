import { Injectable } from '@nestjs/common';
import { ProfitAdapter, ProfitConnectionTest, ProfitUserRef } from './profit.adapter';

// ============================================================
// Adaptador de fixtures: datos de DESARROLLO/PRUEBA deterministas
// basados en la forma real del reporte "Solicitudes con sus
// renglones" de Profit Plus (Corp. Agropecuaria Venezolana).
// Nunca se usa en producción y queda identificado como fixtures
// en la UI y en /api/health, para no presentar datos ficticios
// como reales.
// ============================================================

const ALMACENES: Record<string, unknown>[] = [
  { almacen: 'Stock 03', nombre: 'Depósito Tránsito 03' },
  { almacen: 'Stock 9999', nombre: 'Traslado entre almacenes 9999' },
  { almacen: 'Stock 68', nombre: 'Almacén Central 68' },
];

// ============================================================
// Vista real: dbo.Solicitudes_Pendientes_Clientes (COR_A3)
// Una fila = un RENGLÓN de solicitud. Columnas reales:
//   nro_solicitud, emision, entrega, co_cli, cli_des,
//   co_art, art_des, pendiente, uni_venta, relacion_empaque, kg,
//   Stock_03, Stock_9999, Stock_68, Stock_PTP
// `pendiente` = cantidad pendiente por despachar (decimal).
// `relacion_empaque` = kg por unidad de venta (35 = saco de 35 kg).
// `kg` = kg del renglón = pendiente × relacion_empaque (calculado en Profit).
// `Stock_03`/`Stock_9999`/`Stock_68`/`Stock_PTP` = existencia del artículo en
// ese almacén (PTP = PT PRODUCCION, creado en Profit el 18/11/2026).
// El catálogo de productos/clientes se DERIVA de estas filas.
// ============================================================
const SOLICITUDES: Record<string, unknown>[] = [
  { nro_solicitud: 3536, emision: '2025-09-03', entrega: '2025-09-10', co_cli: '153064128', cli_des: 'JOSEF HENDRIX HERNANDEZ REYES', vendedor_cliente: 'MEIDY CRISTINA ARIAS VIDAL', vendedor: 'MEIDY CRISTINA ARIAS VIDAL', tipo_cliente: 'L1 EXCLUSIVOS', status_cotizacion: '1', co_art: 'ABABOV58', art_des: 'MULTIPROPOSITO 14% LINEA NARANJA SACO 35 KG', almacen: '6804', cantidad: 217, pendiente: 217, uni_venta: 'SAC', relacion_empaque: 35, kg: 7595, Stock_03: 273, Stock_9999: 21, Stock_68: 0 },
  { nro_solicitud: 3544, emision: '2025-09-04', entrega: '2025-09-09', co_cli: '505835220', cli_des: 'AGRO INVERSIONES MP, C.A', vendedor_cliente: 'LIZ ANTONELLA PEREZ BAEZ', vendedor: 'LIZ ANTONELLA PEREZ BAEZ', tipo_cliente: 'L2 DISTRIBUIDORES', status_cotizacion: '0', co_art: 'ABABOV58', art_des: 'MULTIPROPOSITO 14% LINEA NARANJA SACO 35 KG', almacen: '6804', cantidad: 12, pendiente: 10, uni_venta: 'SAC', relacion_empaque: 35, kg: 350, Stock_03: 273, Stock_9999: 21, Stock_68: 0 },
  { nro_solicitud: 3536, emision: '2025-09-03', entrega: '2025-09-10', co_cli: '153064128', cli_des: 'JOSEF HENDRIX HERNANDEZ REYES', vendedor_cliente: 'MEIDY CRISTINA ARIAS VIDAL', vendedor: 'MEIDY CRISTINA ARIAS VIDAL', tipo_cliente: 'L1 EXCLUSIVOS', status_cotizacion: '1', co_art: 'ABAGP13', art_des: 'GALLINA PONEDORA PLUS 18% - 40 KG', almacen: '6804', cantidad: 6, pendiente: 6, uni_venta: 'SAC', relacion_empaque: 40, kg: 240, Stock_03: 1, Stock_9999: 0, Stock_68: 0 },
  { nro_solicitud: 3550, emision: '2025-09-05', entrega: '2025-09-12', co_cli: '153064128', cli_des: 'JOSEF HENDRIX HERNANDEZ REYES', vendedor_cliente: 'MEIDY CRISTINA ARIAS VIDAL', vendedor: 'MEIDY CRISTINA ARIAS VIDAL', tipo_cliente: 'L1 EXCLUSIVOS', status_cotizacion: '0', co_art: 'ABAEQUI01', art_des: 'ALFALFA EN PELLETS L.V SAC (10 KG)', almacen: '03', cantidad: 40, pendiente: 40, uni_venta: 'SAC', relacion_empaque: 10, kg: 400, Stock_03: 5, Stock_9999: 6, Stock_68: 2 },
  // Renglón con pendiente negativo (sobre-compromiso), tal como ocurre en Profit.
  { nro_solicitud: 3561, emision: '2025-09-06', entrega: '2025-09-13', co_cli: '153064128', cli_des: 'JOSEF HENDRIX HERNANDEZ REYES', vendedor_cliente: 'MEIDY CRISTINA ARIAS VIDAL', vendedor: 'MEIDY CRISTINA ARIAS VIDAL', tipo_cliente: 'L1 EXCLUSIVOS', status_cotizacion: '0', co_art: 'ABABOV67', art_des: 'MULTIESPECIE LINEA NARANJA SACO 35 KG', almacen: '6804', cantidad: -247, pendiente: -247, uni_venta: 'SAC', relacion_empaque: 35, kg: -8645, Stock_03: 45, Stock_9999: 12, Stock_68: 0 },
  { nro_solicitud: 3572, emision: '2025-09-08', entrega: '2025-09-15', co_cli: '505835220', cli_des: 'AGRO INVERSIONES MP, C.A', vendedor_cliente: 'LIZ ANTONELLA PEREZ BAEZ', vendedor: 'LIZ ANTONELLA PEREZ BAEZ', tipo_cliente: 'L2 DISTRIBUIDORES', status_cotizacion: '1', co_art: 'ABAPOR47', art_des: 'CERDO DESARROLLO MEDICADO PLUS 18,8% -40 KG', almacen: '6804', cantidad: 35, pendiente: 35, uni_venta: 'SAC', relacion_empaque: 40, kg: 1400, Stock_03: 90, Stock_9999: 0, Stock_68: 0 },
  { nro_solicitud: 3580, emision: '2025-09-09', entrega: '2025-09-16', co_cli: '153064128', cli_des: 'JOSEF HENDRIX HERNANDEZ REYES', vendedor_cliente: 'MEIDY CRISTINA ARIAS VIDAL', vendedor: 'EURIC MANABI VERGARA MELENDEZ', tipo_cliente: 'L1 EXCLUSIVOS', status_cotizacion: '0', co_art: 'ABABOV75', art_des: 'VACA LECHERA 21% ALTA ENERGIA SACO 35 KG', almacen: '6804', cantidad: 55, pendiente: 50, uni_venta: 'SAC', relacion_empaque: 35, kg: 1750, Stock_03: 120, Stock_9999: 8, Stock_68: 15 },
];

// ============================================================
// Estado de cuenta de desarrollo (equivalente a `dbo.docum_cc`).
// Refleja la forma real: FACT suma y ADEL/N-CR restan; `saldo_us` es el
// saldo pendiente del documento y `monto_us` su monto original. Los días
// vencidos vienen resueltos porque en SQL Server los calcula DATEDIFF.
// ============================================================
const FIXTURE_STATEMENT_AS_OF = '2026-10-22T10:00:00.000Z';
const FIXTURE_BS_RATE = 880;

const DOCUMENTOS_PENDIENTES: Array<{
  co_cli: string;
  cli_des: string;
  tipo_doc: string;
  nro_doc: number;
  fec_emis: string;
  fec_venc: string;
  dias_venc: number;
  monto_us: number;
  saldo_us: number;
  signo: number;
}> = [
  { co_cli: '153064128', cli_des: 'JOSEF HENDRIX HERNANDEZ REYES', tipo_doc: 'FACT', nro_doc: 50001001, fec_emis: '2026-09-28T00:00:00.000Z', fec_venc: '2026-10-05T00:00:00.000Z', dias_venc: 17, monto_us: 7750, saldo_us: 175.71, signo: 1 },
  { co_cli: '153064128', cli_des: 'JOSEF HENDRIX HERNANDEZ REYES', tipo_doc: 'ADEL', nro_doc: 55532, fec_emis: '2026-10-08T00:00:00.000Z', fec_venc: '2026-10-08T00:00:00.000Z', dias_venc: 14, monto_us: 20841.79, saldo_us: 0, signo: -1 },
  { co_cli: '153064128', cli_des: 'JOSEF HENDRIX HERNANDEZ REYES', tipo_doc: 'FACT', nro_doc: 50001002, fec_emis: '2026-10-13T00:00:00.000Z', fec_venc: '2026-10-20T00:00:00.000Z', dias_venc: 2, monto_us: 13500, saldo_us: 13500, signo: 1 },
  { co_cli: '153064128', cli_des: 'JOSEF HENDRIX HERNANDEZ REYES', tipo_doc: 'FACT', nro_doc: 50001003, fec_emis: '2026-10-20T00:00:00.000Z', fec_venc: '2026-10-20T00:00:00.000Z', dias_venc: 2, monto_us: 7750, saldo_us: 7517.5, signo: 1 },
  { co_cli: '153064128', cli_des: 'JOSEF HENDRIX HERNANDEZ REYES', tipo_doc: 'ADEL', nro_doc: 56220, fec_emis: '2026-10-20T00:00:00.000Z', fec_venc: '2026-10-20T00:00:00.000Z', dias_venc: 2, monto_us: 21017.5, saldo_us: 21017.5, signo: -1 },
  { co_cli: '153064128', cli_des: 'JOSEF HENDRIX HERNANDEZ REYES', tipo_doc: 'ADEL', nro_doc: 56221, fec_emis: '2026-10-20T00:00:00.000Z', fec_venc: '2026-10-20T00:00:00.000Z', dias_venc: 2, monto_us: 175.71, saldo_us: 175.71, signo: -1 },
  { co_cli: '505835220', cli_des: 'AGRO INVERSIONES MP, C.A', tipo_doc: 'FACT', nro_doc: 50002001, fec_emis: '2026-10-10T00:00:00.000Z', fec_venc: '2026-10-18T00:00:00.000Z', dias_venc: 4, monto_us: 9600, saldo_us: 9600, signo: 1 },
  { co_cli: '505835220', cli_des: 'AGRO INVERSIONES MP, C.A', tipo_doc: 'ADEL', nro_doc: 57001, fec_emis: '2026-10-15T00:00:00.000Z', fec_venc: '2026-10-15T00:00:00.000Z', dias_venc: 7, monto_us: 3000, saldo_us: 3000, signo: -1 },
];

// Límite de crédito de desarrollo (`dbo.clientes.mont_cre`).
const LIMITES_CREDITO: Record<string, number> = {
  '153064128': 25000,
  '505835220': 12000,
};

// Días de crédito de desarrollo (`dbo.clientes.plaz_pag`).
const FIXTURE_PLAZO_PAGO = 15;

// Notas de entrega pendientes de facturar (equivalente a `not_ent.status='0'`).
// `fec_venc` ya viene resuelta como emisión + plazo del cliente porque Profit
// deja el vencimiento de la nota igual a la emisión.
const FIXTURE_STATEMENT_NOTES: Array<{
  co_cli: string;
  fact_num: number;
  fec_emis: string;
  fec_venc: string;
  dias_venc: number;
  monto_us: number;
}> = [
  {
    co_cli: '153064128',
    fact_num: 14073,
    fec_emis: '2026-10-01T00:00:00.000Z',
    fec_venc: '2026-10-16T00:00:00.000Z',
    dias_venc: 6,
    monto_us: 1500,
  },
  {
    co_cli: '153064128',
    fact_num: 14074,
    fec_emis: '2026-10-18T00:00:00.000Z',
    fec_venc: '2026-11-02T00:00:00.000Z',
    dias_venc: -11,
    monto_us: 3000,
  },
  {
    co_cli: '505835220',
    fact_num: 14100,
    fec_emis: '2026-10-05T00:00:00.000Z',
    fec_venc: '2026-10-20T00:00:00.000Z',
    dias_venc: 2,
    monto_us: 900,
  },
];

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function statementRows(params: Record<string, unknown> = {}, limit = 1000): Record<string, unknown>[] {
  const code = String(params.co_cli ?? '').trim().toUpperCase();
  const includeSettled = Number(params.incluir_saldados ?? 0) === 1;
  const currency = String(params.moneda ?? 'USD').toUpperCase() === 'BS' ? 'BS' : 'USD';
  return DOCUMENTOS_PENDIENTES.filter(
    (row) => row.co_cli.toUpperCase() === code && (includeSettled || row.saldo_us > 0),
  )
    .sort((a, b) => b.fec_emis.localeCompare(a.fec_emis) || b.tipo_doc.localeCompare(a.tipo_doc) || b.nro_doc - a.nro_doc)
    .slice(0, limit)
    .map((row) => {
      const factor = currency === 'BS' ? FIXTURE_BS_RATE : 1;
      return {
        co_cli: row.co_cli,
        cli_des: row.cli_des,
        limite_credito: LIMITES_CREDITO[row.co_cli] ?? null,
        plazo_pago: FIXTURE_PLAZO_PAGO,
        tipo_doc: row.tipo_doc,
        nro_doc: row.nro_doc,
        fec_emis: row.fec_emis,
        fec_venc: row.fec_venc,
        dias_venc: row.dias_venc,
        monto: round2(row.monto_us * factor),
        saldo: round2(row.saldo_us * factor),
        signo: row.signo,
        as_of: FIXTURE_STATEMENT_AS_OF,
      };
    });
}

// Equivalente al agregado por cliente de la cartera de Pedidos. Devuelve una
// fila por código solicitado, aunque no tenga documentos (LEFT JOIN).
function statementSummaries(params: Record<string, unknown> = {}, limit = 1000): Record<string, unknown>[] {
  const codes = Object.keys(params)
    .filter((key) => key.startsWith('co_cli_'))
    .map((key) => String(params[key] ?? '').trim().toUpperCase())
    .filter(Boolean);
  const currency = String(params.moneda ?? 'USD').toUpperCase() === 'BS' ? 'BS' : 'USD';
  const factor = currency === 'BS' ? FIXTURE_BS_RATE : 1;

  return [...new Set(codes)].slice(0, limit).map((code) => {
    const docs = DOCUMENTOS_PENDIENTES.filter((row) => row.co_cli.toUpperCase() === code && row.saldo_us > 0);
    const saldo = docs.reduce((acc, row) => acc + row.saldo_us * factor * row.signo, 0);
    const vencidos = docs.filter((row) => row.signo > 0 && row.dias_venc > 0);
    const credito = docs.filter((row) => row.signo < 0).reduce((acc, row) => acc + row.saldo_us * factor, 0);
    return {
      co_cli: code,
      cli_des: docs[0]?.cli_des ?? code,
      limite_credito: LIMITES_CREDITO[code] ?? null,
      plazo_pago: FIXTURE_PLAZO_PAGO,
      saldo: round2(saldo),
      saldo_vencido: round2(vencidos.reduce((acc, row) => acc + row.saldo_us * factor, 0)),
      credito: round2(credito),
      documentos: docs.length,
      vencidos: vencidos.length,
      as_of: FIXTURE_STATEMENT_AS_OF,
    };
  });
}

// Notas pendientes del estado de cuenta de desarrollo.
function statementNotes(params: Record<string, unknown> = {}, limit = 1000): Record<string, unknown>[] {
  const code = String(params.co_cli ?? '').trim().toUpperCase();
  const currency = String(params.moneda ?? 'USD').toUpperCase() === 'BS' ? 'BS' : 'USD';
  const factor = currency === 'BS' ? FIXTURE_BS_RATE : 1;
  return FIXTURE_STATEMENT_NOTES.filter((row) => row.co_cli.toUpperCase() === code)
    .sort((a, b) => b.fec_emis.localeCompare(a.fec_emis) || b.fact_num - a.fact_num)
    .slice(0, limit)
    .map((row) => ({
      co_cli: row.co_cli,
      fact_num: row.fact_num,
      fec_emis: row.fec_emis,
      fec_venc: row.fec_venc,
      dias_venc: row.dias_venc,
      monto: round2(row.monto_us * factor),
      as_of: FIXTURE_STATEMENT_AS_OF,
    }));
}

// Cabecera de `dbo.clientes`: nombre y límite aunque no haya documentos.
function statementClient(params: Record<string, unknown> = {}, limit = 1): Record<string, unknown>[] {
  const code = String(params.co_cli ?? '').trim().toUpperCase();
  const doc = DOCUMENTOS_PENDIENTES.find((row) => row.co_cli.toUpperCase() === code);
  return [
    {
      co_cli: code,
      cli_des: doc?.cli_des ?? code,
      limite_credito: LIMITES_CREDITO[code] ?? null,
      plazo_pago: FIXTURE_PLAZO_PAGO,
      as_of: FIXTURE_STATEMENT_AS_OF,
    },
  ].slice(0, limit);
}

// Agregado de notas por cliente para la cartera de Pedidos.
function statementSummaryNotes(
  params: Record<string, unknown> = {},
  limit = 1000,
): Record<string, unknown>[] {
  const codes = Object.keys(params)
    .filter((key) => key.startsWith('n_co_cli_'))
    .map((key) => String(params[key] ?? '').trim().toUpperCase())
    .filter(Boolean);
  const currency = String(params.moneda ?? 'USD').toUpperCase() === 'BS' ? 'BS' : 'USD';
  const factor = currency === 'BS' ? FIXTURE_BS_RATE : 1;

  return [...new Set(codes)]
    .map((code) => {
      const notes = FIXTURE_STATEMENT_NOTES.filter((row) => row.co_cli.toUpperCase() === code);
      return {
        co_cli: code,
        notas: notes.length,
        monto: round2(notes.reduce((acc, row) => acc + row.monto_us * factor, 0)),
        as_of: FIXTURE_STATEMENT_AS_OF,
      };
    })
    .filter((row) => row.notas > 0)
    .slice(0, limit);
}

// ============================================================
// Cuentas por cobrar de desarrollo (equivalente a `dbo.docum_cc`).
// La fecha de vencimiento se genera relativa a hoy para que los tramos
// (1–30, 31–60, …, +150) siempre tengan contenido al abrir el módulo.
// `tasa` y `saldo` siguen la forma real: el saldo está en Bs y al dividirlo
// por la tasa se obtiene el USD del documento.
// ============================================================
const FIXTURE_RECEIVABLES_RATE = 880;

function receivableDay(offset: number): Date {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offset);
  return date;
}

interface FixtureReceivableInput {
  co_cli: string;
  cli_des: string;
  seller: { code: string; name: string };
  tipo: string;
  tipoDes: string;
  zona: string;
  zonaDes: string;
  segmento: string;
  segmentoDes: string;
  tipo_doc: string;
  nro_doc: number;
  dias: number;
  usd: number;
  limite?: number;
}

function receivableDoc(input: FixtureReceivableInput): Record<string, unknown> {
  const saldo = round2(input.usd * FIXTURE_RECEIVABLES_RATE);
  return {
    co_cli: input.co_cli,
    cli_des: input.cli_des,
    co_ven: input.seller.code,
    ven_des: input.seller.name,
    co_ven_cartera: input.seller.code,
    ven_des_cartera: input.seller.name,
    tipo_doc: input.tipo_doc,
    nro_doc: input.nro_doc,
    fec_emis: receivableDay(-input.dias - 30),
    fec_venc: receivableDay(-input.dias),
    dias_venc: input.dias,
    monto_net: round2(saldo * 1.15),
    saldo,
    tasa: FIXTURE_RECEIVABLES_RATE,
    tipo_cli: input.tipo,
    tipo_des: input.tipoDes,
    co_zon: input.zona,
    zona_des: input.zonaDes,
    co_seg: input.segmento,
    seg_des: input.segmentoDes,
    mont_cre: input.limite ?? null,
    plaz_pag: FIXTURE_PLAZO_PAGO,
    as_of: new Date().toISOString(),
  };
}

const RECEIVABLE_153 = {
  co_cli: '153064128',
  cli_des: 'JOSEF HENDRIX HERNANDEZ REYES',
  seller: { code: '031', name: 'JUILIARD ANGULO' },
  tipo: 'L1',
  tipoDes: 'EXCLUSIVOS',
  zona: '024',
  zonaDes: 'LARA',
  segmento: '09',
  segmentoDes: 'PRODUCTOR',
  limite: 25000,
};

const RECEIVABLE_505 = {
  co_cli: '505835220',
  cli_des: 'AGRO INVERSIONES MP, C.A',
  seller: { code: '025', name: 'MEIDY CRISTINA ARIAS VIDAL' },
  tipo: 'L2',
  tipoDes: 'DISTRIBUIDORES',
  zona: '014',
  zonaDes: 'DISTRITO CAPITAL',
  segmento: '05',
  segmentoDes: 'DISTRIBUIDORES',
  limite: 12000,
};

const RECEIVABLE_900 = {
  co_cli: '900000001',
  cli_des: 'AVICOLA LOS LLANOS, C.A',
  seller: { code: '026', name: 'YARITZA DEL CARMEN PARRA' },
  tipo: 'L2',
  tipoDes: 'DISTRIBUIDORES',
  zona: '007',
  zonaDes: 'CARABOBO',
  segmento: '02',
  segmentoDes: 'MAYORISTAS',
  limite: 20000,
};

const RECEIVABLE_9002 = {
  co_cli: '900000002',
  cli_des: 'GRANJA SAN JOSE, C.A',
  seller: { code: '022', name: 'JAIME FRANCISCO QUINTERO PIÑERO' },
  tipo: 'L3',
  tipoDes: 'MINORISTA',
  zona: '005',
  zonaDes: 'BARINAS',
  segmento: '09',
  segmentoDes: 'PRODUCTOR',
};

const FIXTURE_RECEIVABLES_DOCS: Record<string, unknown>[] = [
  receivableDoc({ ...RECEIVABLE_153, tipo_doc: 'FACT', nro_doc: 50003001, dias: 10, usd: 10 }),
  receivableDoc({ ...RECEIVABLE_153, tipo_doc: 'FACT', nro_doc: 50003002, dias: 45, usd: 20 }),
  receivableDoc({ ...RECEIVABLE_153, tipo_doc: 'FACT', nro_doc: 50003003, dias: 75, usd: 30 }),
  receivableDoc({ ...RECEIVABLE_153, tipo_doc: 'FACT', nro_doc: 50003004, dias: 100, usd: 40 }),
  receivableDoc({ ...RECEIVABLE_153, tipo_doc: 'FACT', nro_doc: 50003005, dias: 130, usd: 50 }),
  receivableDoc({ ...RECEIVABLE_153, tipo_doc: 'FACT', nro_doc: 50003006, dias: 200, usd: 60 }),
  receivableDoc({ ...RECEIVABLE_153, tipo_doc: 'FACT', nro_doc: 50003007, dias: -20, usd: 10 }),
  receivableDoc({ ...RECEIVABLE_153, tipo_doc: 'ADEL', nro_doc: 60001, dias: 3, usd: 5 }),
  receivableDoc({ ...RECEIVABLE_153, tipo_doc: 'N/CR', nro_doc: 60002, dias: 1, usd: 1 }),
  receivableDoc({ ...RECEIVABLE_505, tipo_doc: 'FACT', nro_doc: 50003101, dias: 20, usd: 25 }),
  receivableDoc({ ...RECEIVABLE_505, tipo_doc: 'FACT', nro_doc: 50003102, dias: 180, usd: 35 }),
  // Vencida en 2024: alimenta el tramo viejo de +150 días (hasta 01/01/2025).
  receivableDoc({ ...RECEIVABLE_505, tipo_doc: 'FACT', nro_doc: 50003103, dias: 800, usd: 15 }),
  receivableDoc({ ...RECEIVABLE_505, tipo_doc: 'ADEL', nro_doc: 60003, dias: 2, usd: 3 }),
  receivableDoc({ ...RECEIVABLE_900, tipo_doc: 'FACT', nro_doc: 50003201, dias: 5, usd: 18 }),
  receivableDoc({ ...RECEIVABLE_900, tipo_doc: 'FACT', nro_doc: 50003202, dias: 160, usd: 28 }),
  receivableDoc({ ...RECEIVABLE_9002, tipo_doc: 'FACT', nro_doc: 50003301, dias: 0, usd: 5 }),
  receivableDoc({ ...RECEIVABLE_9002, tipo_doc: 'FACT', nro_doc: 50003302, dias: -15, usd: 7 }),
  receivableDoc({ ...RECEIVABLE_9002, tipo_doc: 'ADEL', nro_doc: 60004, dias: 4, usd: 3 }),
];

// Notas de entrega pendientes de facturar: entran a la cartera como `N/E`.
// Una vencida y una por vencer para ejercitar los tramos y el saldo.
const FIXTURE_RECEIVABLES_PENDING_NOTES: Record<string, unknown>[] = [
  receivableDoc({ ...RECEIVABLE_153, tipo_doc: 'N/E', nro_doc: 14073, dias: 12, usd: 12 }),
  receivableDoc({ ...RECEIVABLE_153, tipo_doc: 'N/E', nro_doc: 14074, dias: -10, usd: 18 }),
  receivableDoc({ ...RECEIVABLE_505, tipo_doc: 'N/E', nro_doc: 14100, dias: 20, usd: 9 }),
];

const FIXTURE_RECEIVABLES_PAYMENTS: Record<string, unknown>[] = [
  {
    co_cli: '153064128',
    ultimo_pago: receivableDay(-12),
    dias_sin_pago: 12,
    cobrado_90_bs: 8800,
    cobrado_90_usd: 10,
    cobrado_12m_bs: 26400,
    cobrado_12m_usd: 30,
    cobrado_12m_a_tiempo_bs: 17600,
    cobrado_12m_a_tiempo_usd: 20,
    pagos_12m: 3,
    pagos_12m_a_tiempo: 2,
  },
  {
    co_cli: '505835220',
    ultimo_pago: receivableDay(-45),
    dias_sin_pago: 45,
    cobrado_90_bs: 0,
    cobrado_90_usd: 0,
    cobrado_12m_bs: 44000,
    cobrado_12m_usd: 50,
    cobrado_12m_a_tiempo_bs: 17600,
    cobrado_12m_a_tiempo_usd: 20,
    pagos_12m: 2,
    pagos_12m_a_tiempo: 1,
  },
  {
    co_cli: '900000001',
    ultimo_pago: receivableDay(-3),
    dias_sin_pago: 3,
    cobrado_90_bs: 17600,
    cobrado_90_usd: 20,
    cobrado_12m_bs: 26400,
    cobrado_12m_usd: 30,
    cobrado_12m_a_tiempo_bs: 17600,
    cobrado_12m_a_tiempo_usd: 20,
    pagos_12m: 2,
    pagos_12m_a_tiempo: 1,
  },
];

// Reparto de la cobranza de 12 meses por atraso al pagar. Suma los mismos
// 110 USD / 96.800 Bs / 7 aplicaciones que `FIXTURE_RECEIVABLES_PAYMENTS`,
// para que la segunda barra de «Cartera + venta» cuadre con sus totales.
const FIXTURE_RECEIVABLES_PAYMENT_AGING: Record<string, unknown>[] = [
  { tramo: 'POR_VENCER', monto_bs: 52800, monto_usd: 60, pagos: 4 },
  { tramo: 'D1_30', monto_bs: 17600, monto_usd: 20, pagos: 1 },
  { tramo: 'D31_60', monto_bs: 13200, monto_usd: 15, pagos: 1 },
  { tramo: 'D61_90', monto_bs: 13200, monto_usd: 15, pagos: 1 },
];

function collectedReceivableDoc(
  input: FixtureReceivableInput & { cob_num: number; cob_offset: number },
): Record<string, unknown> {
  const base = receivableDoc(input);
  return {
    ...base,
    cob_num: input.cob_num,
    fec_cob: receivableDay(input.cob_offset),
    cobrado_hoy: input.cob_offset === 0 ? 1 : 0,
  };
}

const FIXTURE_RECEIVABLES_COLLECTED_DOCS: Record<string, unknown>[] = [
  collectedReceivableDoc({ ...RECEIVABLE_153, tipo_doc: 'FACT', nro_doc: 50002001, cob_num: 90001, dias: 0, cob_offset: 0, usd: 10 }),
  collectedReceivableDoc({ ...RECEIVABLE_153, tipo_doc: 'FACT', nro_doc: 50002002, cob_num: 90002, dias: -5, cob_offset: -12, usd: 10 }),
  collectedReceivableDoc({ ...RECEIVABLE_153, tipo_doc: 'FACT', nro_doc: 50002003, cob_num: 90003, dias: 18, cob_offset: -25, usd: 10 }),
  collectedReceivableDoc({ ...RECEIVABLE_505, tipo_doc: 'FACT', nro_doc: 50002101, cob_num: 90004, dias: 0, cob_offset: -45, usd: 20 }),
  collectedReceivableDoc({ ...RECEIVABLE_505, tipo_doc: 'FACT', nro_doc: 50002102, cob_num: 90005, dias: 45, cob_offset: -60, usd: 15 }),
  collectedReceivableDoc({ ...RECEIVABLE_505, tipo_doc: 'FACT', nro_doc: 50002103, cob_num: 90006, dias: 75, cob_offset: -80, usd: 15 }),
  collectedReceivableDoc({ ...RECEIVABLE_900, tipo_doc: 'FACT', nro_doc: 50002201, cob_num: 90007, dias: -2, cob_offset: -3, usd: 20 }),
  collectedReceivableDoc({ ...RECEIVABLE_900, tipo_doc: 'FACT', nro_doc: 50002202, cob_num: 90008, dias: 14, cob_offset: -18, usd: 10 }),
];

// Forecast mensual de desarrollo (equivalente a `dbo.forecast`).
// `forecast_mes` viene en la presentación del artículo (sacos para SAC, kg para
// granel), igual que en Profit; el servicio lo convierte a kg con `uni_relac`.
// Los valores se eligen para que la pestaña «Ventas vs Forecast» tenga metas
// realistas (~1,5 M kg/mes). `fecha` (mes de vigencia) se genera por cada mes
// pedido en `forecastRows`.
const FORECAST: Record<string, unknown>[] = [
  { co_art: 'ABABOV58', forecast_mes: 4_571, uni_venta: 'SAC', uni_relac: 35 }, // ≈159.985 kg
  { co_art: 'ABAGP13', forecast_mes: 9_000, uni_venta: 'SAC', uni_relac: 40 }, // 360.000 kg
  { co_art: 'ABAEQUI01', forecast_mes: 10_000, uni_venta: 'SAC', uni_relac: 10 }, // 100.000 kg
  { co_art: 'ABABOV67', forecast_mes: 9_714, uni_venta: 'SAC', uni_relac: 35 }, // ≈339.990 kg
  { co_art: 'ABAPOR47', forecast_mes: 3_875, uni_venta: 'SAC', uni_relac: 40 }, // 155.000 kg
  { co_art: 'ABABOV75', forecast_mes: 2_429, uni_venta: 'SAC', uni_relac: 35 }, // ≈85.015 kg
];

// ============================================================
// Ventas de desarrollo (equivalente a `dbo.not_ent` + `dbo.reng_nde`).
//
// Se generan de forma DETERMINISTA a partir de la fecha de arranque: los
// últimos 18 meses, de lunes a sábado, con una onda fija por día y artículo.
// Así la pestaña «Ventas vs Forecast» se puede probar sin Profit y sin que
// las cifras cambien entre renders.
// ============================================================
interface FixtureSaleProduct {
  co_art: string;
  art_des: string;
  uni_venta: string;
  uni_relac: number;
  /** Sacos/día de referencia (en día hábil normal). */
  baseSacks: number;
}

const SALES_PRODUCTS: FixtureSaleProduct[] = [
  { co_art: 'ABABOV58', art_des: 'MULTIPROPOSITO 14% LINEA NARANJA SACO 35 KG', uni_venta: 'SAC', uni_relac: 35, baseSacks: 250 },
  { co_art: 'ABAGP13', art_des: 'GALLINA PONEDORA PLUS 18% - 40 KG', uni_venta: 'SAC', uni_relac: 40, baseSacks: 300 },
  { co_art: 'ABAEQUI01', art_des: 'ALFALFA EN PELLETS L.V SAC (10 KG)', uni_venta: 'SAC', uni_relac: 10, baseSacks: 500 },
  { co_art: 'ABABOV67', art_des: 'MULTIESPECIE LINEA NARANJA SACO 35 KG', uni_venta: 'SAC', uni_relac: 35, baseSacks: 500 },
  { co_art: 'ABAPOR47', art_des: 'CERDO DESARROLLO MEDICADO PLUS 18,8% -40 KG', uni_venta: 'SAC', uni_relac: 40, baseSacks: 200 },
  { co_art: 'ABABOV75', art_des: 'VACA LECHERA 21% ALTA ENERGIA SACO 35 KG', uni_venta: 'SAC', uni_relac: 35, baseSacks: 150 },
];

function isoUtc(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function buildDailySales(): Record<string, unknown>[] {
  const rows: Record<string, unknown>[] = [];
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const start = Date.UTC(now.getFullYear(), now.getMonth() - 17, 1);

  for (let time = start; time < todayUtc; time += 86_400_000) {
    const date = new Date(time);
    const weekday = date.getUTCDay();
    if (weekday === 0) continue; // domingo: casi no se despacha
    if (weekday === 6 && date.getUTCDate() % 3 === 0) continue; // sábado flojo ocasional
    const day = date.getUTCDate();
    const monthFactor = 0.82 + ((date.getUTCMonth() * 7) % 9) / 40;

    SALES_PRODUCTS.forEach((product, index) => {
      const wave = ((day * 37 + index * 11) % 23) - 11; // −11 % … +11 %
      const sacks = Math.max(0, Math.round(product.baseSacks * monthFactor * (1 + wave / 100)));
      if (sacks === 0) return;
      rows.push({
        fecha: isoUtc(date),
        co_art: product.co_art,
        art_des: product.art_des,
        uni_venta: product.uni_venta,
        uni_relac: product.uni_relac,
        unid: sacks,
        kg: sacks * product.uni_relac,
      });
    });
  }

  return rows;
}

const SALES_DAILY = buildDailySales();

// Tipo de cambio de desarrollo (Bs/US$): mismo orden de magnitud que Profit.
// Lo usa el plan de producción para el equivalente en bolívares del vendido.
const FIXTURE_EXCHANGE_RATE = 920;

// Precio medio de desarrollo (USD/kg) para que el vendido tenga importe.
const FIXTURE_PRICE_PER_KG = 0.45;

// ============================================================
// Vendedoras de desarrollo: asignación determinista de cada venta a una
// vendedora y a un cliente. El reparto se mantiene estable entre renders y
// permite probar cuotas, clientes y la franja de participación sin Profit.
// ============================================================
const FIXTURE_SELLERS = [
  { code: '012', name: 'LIZ ANTONELLA PEREZ BAEZ' },
  { code: '025', name: 'MEIDY CRISTINA ARIAS VIDAL' },
  { code: '031', name: 'JUILIARD ANGULO' },
  { code: '026', name: 'YARITZA DEL CARMEN PARRA' },
  { code: '022', name: 'JAIME FRANCISCO QUINTERO PIÑERO' },
];

const FIXTURE_SELLER_CLIENTS = [
  { code: '153064128', name: 'JOSEF HENDRIX HERNANDEZ REYES', tipo: 'L1 EXCLUSIVOS' },
  { code: '505835220', name: 'AGRO INVERSIONES MP, C.A', tipo: 'L2 DISTRIBUIDORES' },
  { code: '900000001', name: 'AVICOLA LOS LLANOS, C.A', tipo: 'L2 DISTRIBUIDORES' },
  { code: '900000002', name: 'GRANJA SAN JOSE, C.A', tipo: 'L3 MINORISTA' },
  { code: '900000003', name: 'INACTIVO DESDE 2025, C.A', tipo: 'L3 MINORISTA' },
  { code: '900000004', name: 'AGROPECUARIA EL SOL, C.A', tipo: 'L2 DISTRIBUIDORES' },
  { code: '900000005', name: 'GRANJA LA ESPERANZA, C.A', tipo: 'L3 MINORISTA' },
];

// Cartera de desarrollo: cada cliente pertenece a un vendedor distinto del
// que firma sus notas. Así se puede ver el cruce cartera/nota en la UI.
const FIXTURE_PORTFOLIO = new Map(
  FIXTURE_SELLER_CLIENTS.map((client, index) => [
    client.code,
    FIXTURE_SELLERS[(index + 2) % FIXTURE_SELLERS.length]!,
  ]),
);

// Cliente con cartera pero sin compras: ejercita el caso «asignado y en cero».
const FIXTURE_PORTFOLIO_EXTRAS = [
  { code: '900000099', name: 'CLIENTE SIN COMPRAS, C.A', tipo: 'L3 MINORISTA', sellerCode: '012' },
];

function sellerPortfolio(limit: number): Record<string, unknown>[] {
  const rows = FIXTURE_SELLER_CLIENTS.map((client) => {
    const seller = FIXTURE_PORTFOLIO.get(client.code)!;
    return {
      co_ven: seller.code,
      ven_des: seller.name,
      co_cli: client.code,
      cli_des: client.name,
      tipo: client.tipo,
    };
  });
  for (const extra of FIXTURE_PORTFOLIO_EXTRAS) {
    const seller = FIXTURE_SELLERS.find((entry) => entry.code === extra.sellerCode);
    if (!seller) continue;
    rows.push({
      co_ven: seller.code,
      ven_des: seller.name,
      co_cli: extra.code,
      cli_des: extra.name,
      tipo: extra.tipo,
    });
  }
  return rows.slice(0, limit);
}

function fixtureSellerOf(fecha: string, coArt: string) {
  const day = Number(fecha.slice(8, 10)) || 1;
  const productIndex = Math.max(0, SALES_PRODUCTS.findIndex((product) => product.co_art === coArt));
  const clientIndex = (day * 13 + productIndex * 5) % FIXTURE_SELLER_CLIENTS.length;
  return {
    seller: FIXTURE_SELLERS[clientIndex % FIXTURE_SELLERS.length]!,
    client: FIXTURE_SELLER_CLIENTS[clientIndex]!,
  };
}

function sellerSalesMonthly(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  const buckets = new Map<
    string,
    {
      anio: number;
      mes: number;
      co_ven_nota: string;
      ven_nota: string;
      co_ven_cartera: string;
      ven_cartera: string;
      co_cli: string;
      cli_des: string;
      tipo: string;
      unid: number;
      kg: number;
      dias: Set<string>;
      ultima: string;
    }
  >();

  for (const row of SALES_DAILY) {
    const day = String(row.fecha);
    if (from && day < from) continue;
    if (to && day >= to) continue;
    const { seller, client } = fixtureSellerOf(day, String(row.co_art));
    const portfolio = FIXTURE_PORTFOLIO.get(client.code) ?? seller;
    const [year, month] = day.split('-');
    const key = `${year}-${month}-${seller.code}-${client.code}`;
    const bucket = buckets.get(key) ?? {
      anio: Number(year),
      mes: Number(month),
      co_ven_nota: seller.code,
      ven_nota: seller.name,
      co_ven_cartera: portfolio.code,
      ven_cartera: portfolio.name,
      co_cli: client.code,
      cli_des: client.name,
      tipo: client.tipo,
      unid: 0,
      kg: 0,
      dias: new Set<string>(),
      ultima: day,
    };
    bucket.unid += Number(row.unid);
    bucket.kg += Number(row.kg);
    bucket.dias.add(day);
    if (day > bucket.ultima) bucket.ultima = day;
    buckets.set(key, bucket);
  }

  return [...buckets.values()].map((bucket) => ({
    anio: bucket.anio,
    mes: bucket.mes,
    co_ven_nota: bucket.co_ven_nota,
    ven_nota: bucket.ven_nota,
    co_ven_cartera: bucket.co_ven_cartera,
    ven_cartera: bucket.ven_cartera,
    // Compatibilidad con consumidores antiguos del fixture.
    co_ven: bucket.co_ven_nota,
    ven_des: bucket.ven_nota,
    co_cli: bucket.co_cli,
    cli_des: bucket.cli_des,
    tipo: bucket.tipo,
    unid: bucket.unid,
    kg: bucket.kg,
    // En fixtures no hay número de nota por línea: se usa el día como unidad
    // de documento (suficiente para la UI de desarrollo).
    notas: bucket.dias.size,
    ultima: bucket.ultima,
  })).slice(0, limit);
}

// Nombre del vendedor para el expediente de productos.
function sellerNameFixture(params: Record<string, unknown>, _limit: number): Record<string, unknown>[] {
  const code = String(params.coVen ?? '').trim();
  const seller = FIXTURE_SELLERS.find((entry) => entry.code === code);
  return seller ? [{ ven_des: seller.name }] : [];
}

// Productos vendidos por un vendedor: misma asignación cartera/nota que el
// resto de fixtures. Devuelve las filas que el servicio agrega por producto.
function sellerProductsFixture(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  const coVen = String(params.coVen ?? '').trim();
  const buckets = new Map<
    string,
    {
      anio: number;
      mes: number;
      co_art: string;
      art_des: string;
      uni_venta: string;
      uni_relac: number;
      co_cli: string;
      co_ven_nota: string;
      co_ven_cartera: string;
      unid: number;
      kg: number;
      dias: Set<string>;
      ultima: string;
    }
  >();

  for (const row of SALES_DAILY) {
    const day = String(row.fecha);
    if (from && day < from) continue;
    if (to && day >= to) continue;
    const { seller, client } = fixtureSellerOf(day, String(row.co_art));
    const portfolio = FIXTURE_PORTFOLIO.get(client.code) ?? seller;
    if (coVen && seller.code !== coVen && portfolio.code !== coVen) continue;
    const [year, month] = day.split('-');
    const key = `${year}-${month}-${row.co_art}-${client.code}-${seller.code}-${portfolio.code}`;
    const bucket = buckets.get(key) ?? {
      anio: Number(year),
      mes: Number(month),
      co_art: String(row.co_art),
      art_des: String(row.art_des),
      uni_venta: String(row.uni_venta),
      uni_relac: Number(row.uni_relac),
      co_cli: client.code,
      co_ven_nota: seller.code,
      co_ven_cartera: portfolio.code,
      unid: 0,
      kg: 0,
      dias: new Set<string>(),
      ultima: day,
    };
    bucket.unid += Number(row.unid);
    bucket.kg += Number(row.kg);
    bucket.dias.add(day);
    if (day > bucket.ultima) bucket.ultima = day;
    buckets.set(key, bucket);
  }

  return [...buckets.values()]
    .map((bucket) => ({
      anio: bucket.anio,
      mes: bucket.mes,
      co_art: bucket.co_art,
      art_des: bucket.art_des,
      uni_venta: bucket.uni_venta,
      uni_relac: bucket.uni_relac,
      co_cli: bucket.co_cli,
      co_ven_nota: bucket.co_ven_nota,
      co_ven_cartera: bucket.co_ven_cartera,
      unid: bucket.unid,
      kg: bucket.kg,
      notas: bucket.dias.size,
      ultima: bucket.ultima,
    }))
    .slice(0, limit);
}

// Ventas por cliente y artículo (desviación por cliente). Reutiliza la misma
// asignación determinista de vendedora/cliente que las ventas por vendedora,
// pero agrupa por mes, cliente y artículo. No altera los totales del informe
// de productos: cada fila de SALES_DAILY se atribuye a un solo cliente.
function customerProductSales(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  const buckets = new Map<
    string,
    {
      anio: number;
      mes: number;
      co_cli: string;
      cli_des: string;
      co_art: string;
      art_des: string;
      uni_venta: string;
      uni_relac: number;
      unid: number;
      kg: number;
      ultima: string;
    }
  >();

  for (const row of SALES_DAILY) {
    const day = String(row.fecha);
    if (from && day < from) continue;
    if (to && day >= to) continue;
    const productCode = String(row.co_art);
    const { client } = fixtureSellerOf(day, productCode);
    const [year, month] = day.split('-');
    const key = `${year}-${month}-${client.code}-${productCode}`;
    const bucket = buckets.get(key) ?? {
      anio: Number(year),
      mes: Number(month),
      co_cli: client.code,
      cli_des: client.name,
      co_art: productCode,
      art_des: String(row.art_des),
      uni_venta: String(row.uni_venta),
      uni_relac: Number(row.uni_relac),
      unid: 0,
      kg: 0,
      ultima: day,
    };
    bucket.unid += Number(row.unid);
    bucket.kg += Number(row.kg);
    if (day > bucket.ultima) bucket.ultima = day;
    buckets.set(key, bucket);
  }

  return [...buckets.values()]
    .map((bucket) => ({
      anio: bucket.anio,
      mes: bucket.mes,
      co_cli: bucket.co_cli,
      cli_des: bucket.cli_des,
      co_art: bucket.co_art,
      art_des: bucket.art_des,
      uni_venta: bucket.uni_venta,
      uni_relac: bucket.uni_relac,
      unid: bucket.unid,
      kg: bucket.kg,
      ultima_factura: bucket.ultima,
    }))
    .slice(0, limit);
}

// Kg por cliente y mes de la ventana histórica (meta de 3 meses). Misma
// asignación determinista de cliente que `customerProductSales`, pero agrupada
// solo por cliente y mes para que el informe pueda promediar la meta.
function customerSalesMonthly(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  const buckets = new Map<
    string,
    { anio: number; mes: number; co_cli: string; cli_des: string; kg: number; unid: number; ultima: string }
  >();

  for (const row of SALES_DAILY) {
    const day = String(row.fecha);
    if (from && day < from) continue;
    if (to && day >= to) continue;
    const { client } = fixtureSellerOf(day, String(row.co_art));
    const [year, month] = day.split('-');
    const key = `${year}-${month}-${client.code}`;
    const bucket = buckets.get(key) ?? {
      anio: Number(year),
      mes: Number(month),
      co_cli: client.code,
      cli_des: client.name,
      kg: 0,
      unid: 0,
      ultima: day,
    };
    bucket.kg += Number(row.kg);
    bucket.unid += Number(row.unid);
    if (day > bucket.ultima) bucket.ultima = day;
    buckets.set(key, bucket);
  }

  return [...buckets.values()]
    .map((bucket) => ({
      anio: bucket.anio,
      mes: bucket.mes,
      co_cli: bucket.co_cli,
      cli_des: bucket.cli_des,
      kg: bucket.kg,
      unid: bucket.unid,
      ultima_factura: bucket.ultima,
    }))
    .slice(0, limit);
}

function sellerSalesDaily(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  const buckets = new Map<
    string,
    { fecha: string; co_ven_nota: string; co_ven_cartera: string; kg: number; unid: number }
  >();

  for (const row of SALES_DAILY) {
    const day = String(row.fecha);
    if (from && day < from) continue;
    if (to && day >= to) continue;
    const { seller, client } = fixtureSellerOf(day, String(row.co_art));
    const portfolio = FIXTURE_PORTFOLIO.get(client.code) ?? seller;
    const key = `${day}-${seller.code}-${portfolio.code}`;
    const bucket = buckets.get(key) ?? {
      fecha: day,
      co_ven_nota: seller.code,
      co_ven_cartera: portfolio.code,
      kg: 0,
      unid: 0,
    };
    bucket.kg += Number(row.kg);
    bucket.unid += Number(row.unid);
    buckets.set(key, bucket);
  }

  return [...buckets.values()]
    .map((bucket) => {
      const sellerIndex = Math.max(0, FIXTURE_SELLERS.findIndex((seller) => seller.code === bucket.co_ven_nota));
      return {
        ...bucket,
        co_ven: bucket.co_ven_nota,
        notas: 1 + ((Number(bucket.fecha.slice(8, 10)) + sellerIndex) % 3),
      };
    })
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.co_ven_nota.localeCompare(b.co_ven_nota))
    .slice(0, limit);
}


function paramDay(value: unknown): string {
  if (value instanceof Date) return isoUtc(value);
  return String(value ?? '').slice(0, 10);
}

// ============================================================
// Analítica comercial de Pedidos (desarrollo).
//
// Se deriva del mismo `SALES_DAILY` del Forecast, así los kg de la pestaña
// «Ventas» cuadran con el resto de módulos. La facturación usa un precio/kg
// determinista: sirve para ver la serie y el toggle USD/Bs, no para validar
// importes reales.
// ============================================================

interface FixtureAnalyticsSale {
  fecha: string;
  co_art: string;
  art_des: string;
  unid: number;
  uni_venta: string;
  kg: number;
  sellerCode: string;
  sellerName: string;
  clientCode: string;
  clientName: string;
  clientType: string;
}

function fixtureAnalyticsSales(params: Record<string, unknown>): FixtureAnalyticsSale[] {
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  const vendor = String(params.vendor ?? '').trim();
  const tipo = String(params.tipo ?? '').trim();
  const rows: FixtureAnalyticsSale[] = [];

  for (const row of SALES_DAILY) {
    const day = String(row.fecha);
    if (from && day < from) continue;
    if (to && day >= to) continue;
    const { seller, client } = fixtureSellerOf(day, String(row.co_art));
    if (vendor && seller.name !== vendor) continue;
    if (tipo && client.tipo !== tipo) continue;
    rows.push({
      fecha: day,
      co_art: String(row.co_art),
      art_des: String(row.art_des),
      unid: Number(row.unid),
      uni_venta: String(row.uni_venta),
      kg: Number(row.kg),
      sellerCode: seller.code,
      sellerName: seller.name,
      clientCode: client.code,
      clientName: client.name,
      clientType: client.tipo,
    });
  }
  return rows;
}

function analyticsMonthly(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const buckets = new Map<
    string,
    {
      anio: number;
      mes: number;
      co_cli: string;
      cli_des: string;
      co_ven: string;
      ven_des: string;
      tipo: string;
      unid: number;
      sacos: number;
      kg: number;
      dias: Set<string>;
      ultima: string;
    }
  >();

  for (const row of fixtureAnalyticsSales(params)) {
    const [year, month] = row.fecha.split('-');
    const key = `${year}-${month}|${row.clientCode}|${row.sellerCode}`;
    const bucket = buckets.get(key) ?? {
      anio: Number(year),
      mes: Number(month),
      co_cli: row.clientCode,
      cli_des: row.clientName,
      co_ven: row.sellerCode,
      ven_des: row.sellerName,
      tipo: row.clientType,
      unid: 0,
      sacos: 0,
      kg: 0,
      dias: new Set<string>(),
      ultima: row.fecha,
    };
    bucket.unid += row.unid;
    bucket.sacos += row.uni_venta === 'SAC' ? row.unid : 0;
    bucket.kg += row.kg;
    bucket.dias.add(row.fecha);
    if (row.fecha > bucket.ultima) bucket.ultima = row.fecha;
    buckets.set(key, bucket);
  }

  return [...buckets.values()]
    .sort((a, b) => a.anio - b.anio || a.mes - b.mes || b.kg - a.kg)
    .slice(0, limit)
    .map((bucket) => ({
      anio: bucket.anio,
      mes: bucket.mes,
      co_cli: bucket.co_cli,
      cli_des: bucket.cli_des,
      co_ven: bucket.co_ven,
      ven_des: bucket.ven_des,
      tipo: bucket.tipo,
      unid: round2(bucket.unid),
      sacos: round2(bucket.sacos),
      kg: round2(bucket.kg),
      notas: bucket.dias.size,
      ultima: bucket.ultima,
    }));
}

function analyticsBilling(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const currency = String(params.moneda ?? 'USD');
  const factor = currency === 'VES' ? 36.5 : 1;
  return analyticsMonthly(params, limit).map((row) => {
    const digits = String(row.co_cli).replace(/\D/g, '');
    const price = 0.4 + ((Number(digits.slice(-2)) || 1) % 7) * 0.02;
    return {
      anio: row.anio,
      mes: row.mes,
      co_cli: row.co_cli,
      facturado: round2(Number(row.kg) * price * factor),
      creditos: 0,
      documentos: Number(row.notas),
      sin_tasa: 0,
    };
  });
}

function analyticsProducts(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const buckets = new Map<
    string,
    { anio: number; mes: number; co_art: string; art_des: string; unid: number; sacos: number; kg: number; dias: Set<string> }
  >();

  for (const row of fixtureAnalyticsSales(params)) {
    const [year, month] = row.fecha.split('-');
    const key = `${year}-${month}|${row.co_art}`;
    const bucket = buckets.get(key) ?? {
      anio: Number(year),
      mes: Number(month),
      co_art: row.co_art,
      art_des: row.art_des,
      unid: 0,
      sacos: 0,
      kg: 0,
      dias: new Set<string>(),
    };
    bucket.unid += row.unid;
    bucket.sacos += row.uni_venta === 'SAC' ? row.unid : 0;
    bucket.kg += row.kg;
    bucket.dias.add(row.fecha);
    buckets.set(key, bucket);
  }

  return [...buckets.values()]
    .sort((a, b) => a.anio - b.anio || a.mes - b.mes || b.kg - a.kg)
    .slice(0, limit)
    .map((bucket) => ({
      anio: bucket.anio,
      mes: bucket.mes,
      co_art: bucket.co_art,
      art_des: bucket.art_des,
      unid: round2(bucket.unid),
      sacos: round2(bucket.sacos),
      kg: round2(bucket.kg),
      notas: bucket.dias.size,
    }));
}

function analyticsDaily(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const buckets = new Map<string, { fecha: string; kg: number; unid: number; clientes: Set<string> }>();
  for (const row of fixtureAnalyticsSales(params)) {
    const bucket = buckets.get(row.fecha) ?? { fecha: row.fecha, kg: 0, unid: 0, clientes: new Set<string>() };
    bucket.kg += row.kg;
    bucket.unid += row.unid;
    bucket.clientes.add(row.clientCode);
    buckets.set(row.fecha, bucket);
  }
  return [...buckets.values()]
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .slice(0, limit)
    .map((bucket) => ({
      fecha: bucket.fecha,
      kg: round2(bucket.kg),
      unid: round2(bucket.unid),
      notas: bucket.clientes.size,
    }));
}

// ============================================================
// Clientes de desarrollo: catálogo completo y ventas por cliente.
//
// El catálogo añade clientes SIN pedido para probar la cartera por ventas.
// Las ventas son deterministas y respetan la unidad: los perfiles SAC se
// reportan en sacos y los KG en kg (nunca se mezclan en la misma columna).
// ============================================================
const EXTRA_CLIENTS = [
  {
    co_cli: '900000001',
    cli_des: 'AVICOLA LOS LLANOS, C.A',
    tipo_cliente: 'L2 DISTRIBUIDORES',
    vendedor: 'JULIARD ANGULO',
  },
  {
    co_cli: '900000002',
    cli_des: 'GRANJA SAN JOSE, C.A',
    tipo_cliente: 'L3 MINORISTA',
    vendedor: 'MEIDY CRISTINA ARIAS VIDAL',
  },
  {
    co_cli: '900000003',
    cli_des: 'INACTIVO DESDE 2025, C.A',
    tipo_cliente: 'L3 MINORISTA',
    vendedor: 'LIZ ANTONELLA PEREZ BAEZ',
  },
];

interface FixtureCustomerSalesProfile {
  code: string;
  uom: 'SAC' | 'KG';
  /** Sacos/mes si SAC; kg/mes si KG. */
  base: number;
  /** Kg por saco (1 para KG). */
  kgPerUom: number;
  seed: number;
  /** 0 = vende este mes; 13 = dejó de vender hace más de un año. */
  lastSaleMonthsAgo: number;
  firstSaleMonthsAgo: number;
}

const CUSTOMER_SALES_PROFILES: FixtureCustomerSalesProfile[] = [
  { code: '153064128', uom: 'SAC', base: 140, kgPerUom: 35, seed: 1, lastSaleMonthsAgo: 0, firstSaleMonthsAgo: 17 },
  { code: '505835220', uom: 'KG', base: 4200, kgPerUom: 1, seed: 2, lastSaleMonthsAgo: 0, firstSaleMonthsAgo: 17 },
  { code: '900000001', uom: 'SAC', base: 180, kgPerUom: 40, seed: 3, lastSaleMonthsAgo: 0, firstSaleMonthsAgo: 17 },
  { code: '900000002', uom: 'KG', base: 3800, kgPerUom: 1, seed: 4, lastSaleMonthsAgo: 0, firstSaleMonthsAgo: 17 },
  // Solo vendió entre 13 y 17 meses atrás: no debe salir en el universo de 12m.
  { code: '900000003', uom: 'SAC', base: 90, kgPerUom: 35, seed: 5, lastSaleMonthsAgo: 13, firstSaleMonthsAgo: 17 },
];

function customerCatalog(limit: number): Record<string, unknown>[] {
  const byCode = new Map<string, Record<string, unknown>>();
  for (const row of SOLICITUDES) {
    const code = String(row.co_cli);
    if (byCode.has(code)) continue;
    byCode.set(code, {
      co_cli: code,
      cli_des: row.cli_des,
      tipo_cliente: row.tipo_cliente,
      vendedor: row.vendedor_cliente ?? row.vendedor,
    });
  }
  for (const extra of EXTRA_CLIENTS) {
    byCode.set(extra.co_cli, { ...extra });
  }
  return [...byCode.values()].slice(0, limit);
}

function customerSales(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  if (!from || !to || from >= to) return [];

  const now = new Date();
  const rows: Record<string, unknown>[] = [];
  for (const profile of CUSTOMER_SALES_PROFILES) {
    let sacks = 0;
    let kg = 0;
    let totalKg = 0;
    let notas = 0;
    let ultima: string | null = null;

    for (let offset = profile.firstSaleMonthsAgo; offset >= profile.lastSaleMonthsAgo; offset -= 1) {
      const start = isoUtc(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1)));
      const next = isoUtc(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset + 1, 1)));
      // Intersección del mes con la ventana [desde, hasta).
      if (next <= from || start >= to) continue;

      const factor = 0.85 + ((offset * 7 + profile.seed) % 9) / 40;
      const monthSacks = profile.uom === 'SAC' ? Math.round(profile.base * factor) : 0;
      const monthKg = profile.uom === 'KG' ? Math.round(profile.base * factor) : 0;
      sacks += monthSacks;
      kg += monthKg;
      totalKg += monthSacks * profile.kgPerUom + monthKg;
      notas += 1 + (offset % 3);

      const lastDay = isoUtc(new Date(Math.min(Date.parse(next) - 86_400_000, Date.parse(to) - 86_400_000)));
      if (!ultima || lastDay > ultima) ultima = lastDay;
    }

    if (sacks === 0 && kg === 0) continue;
    rows.push({ co_cli: profile.code, sacos: sacks, kg, kg_total: totalKg, notas, ultima });
  }
  return rows.slice(0, limit);
}

// ============================================================
// Ficha 360 de clientes (desarrollo).
//
// A partir del perfil de ventas de `CUSTOMER_SALES_PROFILES` se reparte la
// cantidad mensual entre 3–4 artículos, de modo que siempre haya un producto
// principal, uno que dejó de comprarse y (en clientes activos) uno nuevo.
// Los importes usan un precio/kg determinista para que la facturación sea
// coherente con el volumen y el gráfico tenga las dos series.
// ============================================================
const INSIGHT_SIMILAR_PRODUCTS = [
  { co_art: 'ABASIM01', art_des: 'CRECIMIENTO PESO 20% - 40 KG', uni_venta: 'SAC', uni_relac: 40 },
  { co_art: 'ABASIM02', art_des: 'LECHONES INICIADOR 22% - 25 KG', uni_venta: 'SAC', uni_relac: 25 },
  { co_art: 'ABASIM03', art_des: 'ENGORDE FINAL 18% - 40 KG', uni_venta: 'SAC', uni_relac: 40 },
  { co_art: 'ABASIM04', art_des: 'BOVINO DESARROLLO 16% - 35 KG', uni_venta: 'SAC', uni_relac: 35 },
  { co_art: 'ABASIM05', art_des: 'EQUINO MANTENIMIENTO 12% - 35 KG', uni_venta: 'SAC', uni_relac: 35 },
  { co_art: 'ABASIM06', art_des: 'CONEJO PRODUCCION 17% - 20 KG', uni_venta: 'SAC', uni_relac: 20 },
];

interface FixtureInsightAssignment {
  code: string;
  description: string;
  uom: 'SAC' | 'KG';
  kgPerUom: number;
  share: number;
  startMonthsAgo: number;
  endMonthsAgo: number;
  pricePerKg: number;
  /** Multiplicador para la ventana actual (0.5 = producto en caída). */
  currentFactor: number;
}

function insightAssignments(profile: FixtureCustomerSalesProfile): FixtureInsightAssignment[] {
  const productCount = SALES_PRODUCTS.length;
  const picks = [0, 2, 4].map((offset) => SALES_PRODUCTS[(profile.seed + offset) % productCount]!);
  const active = profile.lastSaleMonthsAgo === 0;
  const shares = active ? [0.55, 0.25, 0.15] : [0.6, 0.3, 0.1];

  const assignments: FixtureInsightAssignment[] = picks.map((product, index) => ({
    code: product.co_art,
    description: profile.uom === 'KG' ? `${product.art_des} - GRANEL` : product.art_des,
    uom: profile.uom,
    kgPerUom: profile.uom === 'SAC' ? profile.kgPerUom : 1,
    share: shares[index]!,
    startMonthsAgo: profile.firstSaleMonthsAgo,
    // El tercer artículo deja de comprarse hace 13 meses: queda como PERDIDO
    // en la ventana de 12 meses, pero se ve en los 12 anteriores.
    endMonthsAgo: index === 2 ? Math.max(13, profile.lastSaleMonthsAgo) : profile.lastSaleMonthsAgo,
    pricePerKg: 0.42 + index * 0.035,
    // El segundo artículo baja a la mitad en los últimos 12 meses (CAYENDO).
    currentFactor: index === 1 ? 0.35 : 1,
  }));

  if (active) {
    const newcomer = SALES_PRODUCTS[(profile.seed + 5) % productCount]!;
    assignments.push({
      code: newcomer.co_art,
      description: profile.uom === 'KG' ? `${newcomer.art_des} - GRANEL` : newcomer.art_des,
      uom: profile.uom,
      kgPerUom: profile.uom === 'SAC' ? profile.kgPerUom : 1,
      share: 0.05,
      startMonthsAgo: 4,
      endMonthsAgo: 0,
      pricePerKg: 0.5,
      currentFactor: 1,
    });
  }

  return assignments;
}

function monthStart(offset: number, now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
}

function customerInsightRows(
  params: Record<string, unknown>,
  limit: number,
): Record<string, unknown>[] {
  const code = String(params.co_cli ?? '').trim().toUpperCase();
  const profile = CUSTOMER_SALES_PROFILES.find((item) => item.code.toUpperCase() === code);
  if (!profile) return [];
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  if (!from || !to || from >= to) return [];

  const now = new Date();
  const assignments = insightAssignments(profile);
  const rows: Record<string, unknown>[] = [];

  for (let offset = profile.firstSaleMonthsAgo; offset >= 0; offset -= 1) {
    const start = monthStart(offset, now);
    const next = monthStart(offset - 1, now);
    const startKey = isoUtc(start);
    const nextKey = isoUtc(next);
    if (nextKey <= from || startKey >= to) continue;

    const factor = 0.85 + ((offset * 7 + profile.seed) % 9) / 40;
    const monthQty = Math.max(0, Math.round(profile.base * factor));
    if (monthQty === 0) continue;

    const active = assignments.filter(
      (assignment) => offset <= assignment.startMonthsAgo && offset >= assignment.endMonthsAgo,
    );
    const weights = active.map((assignment) => {
      const currentWindow = offset <= 11;
      return assignment.share * (currentWindow ? assignment.currentFactor : 1);
    });
    const totalWeight = weights.reduce((acc, value) => acc + value, 0);
    if (totalWeight <= 0) continue;

    const noteCount = 1 + (offset % 3);
    const daysInMonth = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();
    const todayDay = start.getUTCFullYear() === now.getUTCFullYear() && start.getUTCMonth() === now.getUTCMonth()
      ? now.getUTCDate()
      : daysInMonth;

    for (let noteIndex = 0; noteIndex < noteCount; noteIndex += 1) {
      const day = Math.min(
        todayDay,
        3 + ((profile.seed + offset * 5 + noteIndex * 7) % Math.max(1, Math.min(24, todayDay - 2))),
      );
      const fecha = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      if (fecha < from || fecha >= to) continue;
      const nota = 900000 + profile.seed * 1000 + offset * 10 + noteIndex;

      active.forEach((assignment, index) => {
        const weight = weights[index]!;
        const qty = (monthQty * weight) / totalWeight / noteCount;
        const units = profile.uom === 'SAC' ? Math.round(qty * 100) / 100 : Math.round(qty * 100) / 100;
        rows.push({
          anio: start.getUTCFullYear(),
          mes: start.getUTCMonth() + 1,
          nota,
          co_art: assignment.code,
          art_des: assignment.description,
          uni_venta: assignment.uom,
          uni_relac: assignment.kgPerUom,
          unid: units,
          kg: round2(units * assignment.kgPerUom),
          fecha,
          precio_kg: assignment.pricePerKg,
        });
      });
    }
  }

  return rows.slice(0, limit);
}

function customerInsightBilling(
  params: Record<string, unknown>,
  limit: number,
): Record<string, unknown>[] {
  const rows = customerInsightRows(params, 20000);
  const buckets = new Map<
    string,
    { anio: number; mes: number; facturado: number; documentos: Set<string> }
  >();

  for (const row of rows) {
    const key = `${row.anio}-${String(row.mes).padStart(2, '0')}`;
    const bucket = buckets.get(key) ?? {
      anio: Number(row.anio),
      mes: Number(row.mes),
      facturado: 0,
      documentos: new Set<string>(),
    };
    bucket.facturado += Number(row.kg) * Number(row.precio_kg ?? 0.45);
    bucket.documentos.add(String(row.nota));
    buckets.set(key, bucket);
  }

  return [...buckets.values()]
    .sort((a, b) => a.anio - b.anio || a.mes - b.mes)
    .slice(0, limit)
    .map((bucket) => ({
      anio: bucket.anio,
      mes: bucket.mes,
      facturado: round2(bucket.facturado),
      creditos: 0,
      documentos: bucket.documentos.size,
      sin_tasa: 0,
    }));
}

function customerInsightSimilar(
  params: Record<string, unknown>,
  limit: number,
): Record<string, unknown>[] {
  const type = String(params.tipo ?? '').trim().toUpperCase();
  const seed = [...type].reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const totalType = 42 + (seed % 27);
  return INSIGHT_SIMILAR_PRODUCTS.slice(0, limit).map((product, index) => {
    const clients = Math.max(1, totalType - index * 5);
    const kg = clients * (1800 + index * 350);
    return {
      co_art: product.co_art,
      art_des: product.art_des,
      uni_venta: product.uni_venta,
      uni_relac: product.uni_relac,
      clientes: clients,
      unid: Math.round((kg / product.uni_relac) * 100) / 100,
      kg,
      total_tipo: totalType,
    };
  });
}

// Notas de entrega de la ficha 360: se derivan de las filas sintéticas de
// volumen para que el detalle cuadre con los KPIs. El pedido de origen es
// determinista (mismo número en cada consulta); alguna nota trae dos pedidos
// para probar los chips múltiples.
function customerNoteRows(
  params: Record<string, unknown>,
  limit: number,
): Record<string, unknown>[] {
  const rows = customerInsightRows(params, 20000);
  const byNote = new Map<
    string,
    { fecha: string; vendedor: string; sacos: number; kg: number; monto: number; lineas: number }
  >();

  for (const row of rows) {
    const nota = String(row.nota ?? '');
    if (!nota) continue;
    const kg = Number(row.kg ?? 0);
    const fecha = String(row.fecha ?? '');
    // El vendedor de la nota es el que asigna la fixture a su primer renglón;
    // así el nombre es estable entre consultas.
    const vendedor = fixtureSellerOf(fecha, String(row.co_art ?? '')).seller.name;
    const bucket = byNote.get(nota) ?? { fecha, vendedor, sacos: 0, kg: 0, monto: 0, lineas: 0 };
    if (String(row.uni_venta ?? '').toUpperCase() === 'SAC') bucket.sacos += Number(row.unid ?? 0);
    bucket.kg += kg;
    bucket.monto += kg * Number(row.precio_kg ?? 0.45);
    bucket.lineas += 1;
    byNote.set(nota, bucket);
  }

  const moneda = String(params.moneda ?? 'USD').toUpperCase();
  return [...byNote.entries()]
    .sort((a, b) => b[1].fecha.localeCompare(a[1].fecha) || b[0].localeCompare(a[0]))
    .slice(0, limit)
    .map(([nota, bucket]) => ({
      nota,
      fecha: bucket.fecha,
      vendedor: bucket.vendedor,
      monto: round2(moneda === 'USD' ? bucket.monto : bucket.monto * 900),
      sacos: round2(bucket.sacos),
      kg: round2(bucket.kg),
      lineas: bucket.lineas,
    }));
}

// Cobranza de desarrollo para la ficha 360: reutiliza el agregado de
// `FIXTURE_RECEIVABLES_PAYMENTS`. En fixtures no hay recibos separados del año
// en curso, así que el acumulado de 12 meses hace de «cobrado este año».
function customerInsightPayments(params: Record<string, unknown>): Record<string, unknown>[] {
  const code = String(params.co_cli ?? '').trim().toUpperCase();
  const moneda = String(params.moneda ?? 'USD').toUpperCase();
  const item = FIXTURE_RECEIVABLES_PAYMENTS.find(
    (row) => String(row.co_cli ?? '').toUpperCase() === code,
  );
  if (!item) {
    return [{ ultimo_pago: null, dias_sin_pago: null, cobrado_anio: 0, pagos_anio: 0 }];
  }
  return [
    {
      ultimo_pago: item.ultimo_pago,
      dias_sin_pago: item.dias_sin_pago,
      cobrado_anio: moneda === 'BS' ? item.cobrado_12m_bs : item.cobrado_12m_usd,
      pagos_anio: item.pagos_12m,
    },
  ];
}

// Detalle de artículos de cada nota: mismo origen sintético que los totales,
// agregado por producto para que el desplegable muestre una línea por artículo.
function customerNoteItems(
  params: Record<string, unknown>,
  limit: number,
): Record<string, unknown>[] {
  const rows = customerInsightRows(params, 20000);
  const buckets = new Map<
    string,
    { nota: string; co_art: string; art_des: string; uni_venta: string; uni_relac: number; unid: number; kg: number }
  >();

  for (const row of rows) {
    const nota = String(row.nota ?? '');
    const coArt = String(row.co_art ?? '');
    if (!nota || !coArt) continue;
    const key = `${nota}|${coArt}`;
    const bucket = buckets.get(key) ?? {
      nota,
      co_art: coArt,
      art_des: String(row.art_des ?? ''),
      uni_venta: String(row.uni_venta ?? ''),
      uni_relac: Number(row.uni_relac ?? 1),
      unid: 0,
      kg: 0,
    };
    bucket.unid += Number(row.unid ?? 0);
    bucket.kg += Number(row.kg ?? 0);
    buckets.set(key, bucket);
  }

  return [...buckets.values()].slice(0, limit);
}

function customerNoteOrders(
  params: Record<string, unknown>,
  limit: number,
): Record<string, unknown>[] {
  const notes = customerNoteRows({ ...params, moneda: 'USD' }, 20000);
  const rows: Record<string, unknown>[] = [];
  for (const note of notes) {
    const number = Number(note.nota ?? 0);
    const pedido = 5000 + (number % 1800);
    const pedidoProfit = 8000 + (number % 1000);
    rows.push({ nota: note.nota, pedido: String(pedido), pedido_profit: String(pedidoProfit) });
    if (number % 5 === 0) {
      rows.push({ nota: note.nota, pedido: String(pedido + 47), pedido_profit: String(pedidoProfit) });
    }
  }
  return rows.slice(0, limit);
}

// Factura de cada nota: se dejan algunas sin facturar (nota % 7 === 0) para
// ejercitar el «N/T» de la ficha sin depender de Profit.
function customerNoteInvoices(
  params: Record<string, unknown>,
  limit: number,
): Record<string, unknown>[] {
  const notes = customerNoteRows({ ...params, moneda: 'USD' }, 20000);
  return notes
    .filter((note) => Number(note.nota ?? 0) % 7 !== 0)
    .map((note) => ({
      nota: note.nota,
      factura: String(50000000 + (Number(note.nota ?? 0) % 8000)),
    }))
    .slice(0, limit);
}

// Filas de `forecast` para todos los meses del rango [desde, hasta): una fila
// por artículo y mes, con `fecha` en el primer día del mes de vigencia.
function forecastRows(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  if (!from || !to || from >= to) return [];
  const [fromYear, fromMonth] = from.split('-').map(Number) as [number, number];
  if (!Number.isFinite(fromYear) || !Number.isFinite(fromMonth)) return [];
  const rows: Record<string, unknown>[] = [];
  let year = fromYear;
  let month = fromMonth;
  // Tope defensivo: 20 años de meses, de sobra para el histórico del informe.
  for (let guard = 0; guard < 240; guard += 1) {
    const fecha = `${year}-${String(month).padStart(2, '0')}-01`;
    if (fecha >= to) break;
    if (fecha >= from) {
      for (const item of FORECAST) {
        rows.push({
          co_art: item.co_art,
          forecast_mes: item.forecast_mes,
          uni_venta: item.uni_venta,
          uni_relac: item.uni_relac,
          fecha,
        });
      }
    }
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return rows.slice(0, limit);
}

function salesMonthly(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  const buckets = new Map<
    string,
    { anio: number; mes: number; co_art: string; art_des: string; uni_venta: string; uni_relac: number; unid: number; kg: number; ultima_factura: string }
  >();

  for (const row of SALES_DAILY) {
    const day = String(row.fecha);
    if (from && day < from) continue;
    if (to && day >= to) continue;
    const [year, month] = day.split('-');
    const code = String(row.co_art);
    const key = `${year}-${month}-${code}`;
    const bucket = buckets.get(key) ?? {
      anio: Number(year),
      mes: Number(month),
      co_art: code,
      art_des: String(row.art_des),
      uni_venta: String(row.uni_venta),
      uni_relac: Number(row.uni_relac),
      unid: 0,
      kg: 0,
      ultima_factura: day,
    };
    bucket.unid += Number(row.unid);
    bucket.kg += Number(row.kg);
    if (day > bucket.ultima_factura) bucket.ultima_factura = day;
    buckets.set(key, bucket);
  }

  return [...buckets.values()].slice(0, limit);
}

function salesDaily(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  const buckets = new Map<string, { fecha: string; kg: number; unid: number; facturas: number }>();

  for (const row of SALES_DAILY) {
    const day = String(row.fecha);
    if (from && day < from) continue;
    if (to && day >= to) continue;
    const bucket = buckets.get(day) ?? { fecha: day, kg: 0, unid: 0, facturas: 0 };
    bucket.kg += Number(row.kg);
    bucket.unid += Number(row.unid);
    buckets.set(day, bucket);
  }

  // Nº de facturas determinista (varias líneas por factura en la vida real).
  for (const bucket of buckets.values()) {
    bucket.facturas = 2 + (Number(bucket.fecha.slice(8, 10)) % 3);
  }

  return [...buckets.values()].sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, limit);
}

// Desglose por artículo y día (panel «Ventas del día»): misma data fixture que
// `salesDaily`, pero agrupada por `fecha + co_art`.
function salesDailyProducts(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  const buckets = new Map<string, { fecha: string; co_art: string; kg: number; unid: number }>();

  for (const row of SALES_DAILY) {
    const day = String(row.fecha);
    if (from && day < from) continue;
    if (to && day >= to) continue;
    const code = String(row.co_art);
    const key = `${day}|${code}`;
    const bucket = buckets.get(key) ?? { fecha: day, co_art: code, kg: 0, unid: 0 };
    bucket.kg += Number(row.kg);
    bucket.unid += Number(row.unid);
    buckets.set(key, bucket);
  }

  return [...buckets.values()]
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || b.kg - a.kg)
    .slice(0, limit);
}

// Kg e importe por artículo y bloque de semana (plan de producción): misma
// data determinista que `salesDaily`, agrupada por `semana` 1-7 / 8-14 /
// 15-21 / 22-fin. El importe es kg × precio medio de desarrollo.
function salesWeekly(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  const buckets = new Map<string, { co_art: string; semana: number; kg: number; usd: number }>();

  for (const row of SALES_DAILY) {
    const day = String(row.fecha);
    if (from && day < from) continue;
    if (to && day >= to) continue;
    const dayOfMonth = Number(day.slice(8, 10));
    const semana = dayOfMonth <= 7 ? 1 : dayOfMonth <= 14 ? 2 : dayOfMonth <= 21 ? 3 : 4;
    const code = String(row.co_art);
    const key = `${code}|${semana}`;
    const bucket = buckets.get(key) ?? { co_art: code, semana, kg: 0, usd: 0 };
    const kg = Number(row.kg);
    bucket.kg += kg;
    bucket.usd += kg * FIXTURE_PRICE_PER_KG;
    buckets.set(key, bucket);
  }

  return [...buckets.values()]
    .map((bucket) => ({ ...bucket, usd: Math.round(bucket.usd * 100) / 100 }))
    .slice(0, limit);
}

// Ventas por artículo de la ventana de 90 días que usa Disponibilidad para
// calcular «Stock/día». Misma data determinista que el Forecast.
function availabilitySales(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  const buckets = new Map<string, number>();

  for (const row of SALES_DAILY) {
    const day = String(row.fecha);
    if (from && day < from) continue;
    if (to && day >= to) continue;
    const code = String(row.co_art);
    buckets.set(code, (buckets.get(code) ?? 0) + Number(row.unid));
  }

  return [...buckets.entries()]
    .map(([co_art, unid]) => ({ co_art, unid }))
    .slice(0, limit);
}

// Desglose por cliente y artículo de un día (modal «Desglose del día»). Usa la
// misma asignación determinista que las ventas por vendedora, así cada cliente
// recibe una parte estable y los kg cuadran con la serie diaria.
function dailyCustomerProducts(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const from = paramDay(params.desde);
  const to = paramDay(params.hasta);
  const buckets = new Map<
    string,
    {
      fecha: string;
      co_cli: string;
      cli_des: string;
      co_art: string;
      art_des: string;
      uni_venta: string;
      uni_relac: number;
      unid: number;
      kg: number;
    }
  >();

  for (const row of SALES_DAILY) {
    const day = String(row.fecha);
    if (from && day < from) continue;
    if (to && day >= to) continue;
    const productCode = String(row.co_art);
    const { client } = fixtureSellerOf(day, productCode);
    const key = `${day}|${client.code}|${productCode}`;
    const bucket = buckets.get(key) ?? {
      fecha: day,
      co_cli: client.code,
      cli_des: client.name,
      co_art: productCode,
      art_des: String(row.art_des),
      uni_venta: String(row.uni_venta),
      uni_relac: Number(row.uni_relac),
      unid: 0,
      kg: 0,
    };
    bucket.unid += Number(row.unid);
    bucket.kg += Number(row.kg);
    buckets.set(key, bucket);
  }

  return [...buckets.values()]
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || b.kg - a.kg)
    .slice(0, limit);
}

function datasetFor(viewName: string): Record<string, unknown>[] {
  const lower = viewName.toLowerCase();
  if (lower.includes('solicitud') || lower.includes('pendiente')) return SOLICITUDES;
  return [];
}

// Filas equivalentes a `cotiz_c` para la reconciliación de pedidos.
// En fixtures no hay notas de entrega: todos los pedidos siguen abiertos
// (`status='0'`). Los tests del servicio usan un adaptador falso para simular
// el cierre; esto solo mantiene la app de desarrollo operativa.
function lifecycleHeaders(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const numbers = Object.keys(params)
    .filter((key) => /^o\d+$/.test(key))
    .map((key) => String(params[key]))
    .slice(0, limit);
  return numbers.map((nro) => {
    const row = SOLICITUDES.find((item) => String(item.nro_solicitud) === nro);
    return {
      fact_num: Number(nro),
      status: row?.status_cotizacion ?? '0',
      anulada: false,
      fec_emis: row?.emision ?? null,
    };
  });
}

function lifecyclePending(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const wanted = new Set(
    Object.keys(params)
      .filter((key) => /^o\d+$/.test(key))
      .map((key) => String(params[key])),
  );
  const byOrder = new Map<string, { pendiente: number; lineas: number }>();
  for (const row of SOLICITUDES) {
    const nro = String(row.nro_solicitud);
    if (!wanted.has(nro)) continue;
    const bucket = byOrder.get(nro) ?? { pendiente: 0, lineas: 0 };
    bucket.pendiente += Number(row.pendiente ?? 0);
    bucket.lineas += 1;
    byOrder.set(nro, bucket);
  }
  return [...byOrder.entries()].slice(0, limit).map(([nro, bucket]) => ({
    fact_num: Number(nro),
    pendiente: bucket.pendiente,
    lineas: bucket.lineas,
  }));
}

// Cantidad pedida por artículo para la reconciliación (equivalente a
// `reng_cac.total_art` agrupado por solicitud).
function lifecycleLines(params: Record<string, unknown>, limit: number): Record<string, unknown>[] {
  const wanted = new Set(
    Object.keys(params)
      .filter((key) => /^o\d+$/.test(key))
      .map((key) => String(params[key])),
  );
  const byOrder = new Map<string, Map<string, number>>();
  for (const row of SOLICITUDES) {
    const nro = String(row.nro_solicitud);
    if (!wanted.has(nro)) continue;
    const art = String(row.co_art);
    const bucket = byOrder.get(nro) ?? new Map<string, number>();
    bucket.set(art, (bucket.get(art) ?? 0) + Number(row.cantidad ?? 0));
    byOrder.set(nro, bucket);
  }
  const rows: Record<string, unknown>[] = [];
  for (const [solicitud, products] of byOrder) {
    for (const [co_art, qty] of products) rows.push({ solicitud, co_art, qty });
  }
  return rows.slice(0, limit);
}

// Usuarios de desarrollo: mismo papel que `MasterProfit.dbo.VUSUARIOS`.
// La contraseña de todos es `nexo` (modo fixtures, nunca producción).
const FIXTURE_PASSWORD = 'nexo';

const FIXTURE_USERS: ProfitUserRef[] = [
  { code: 'KZAMU', name: 'KEIBER ZAMUDIA' },
  { code: 'ARIV', name: 'ADDISON RIVERO' },
  { code: 'AALV', name: 'ADELIS ALVAREZ' },
  { code: 'ABON', name: 'ADELSON BONILLA' },
  { code: 'TANRIV', name: 'TANIA RIVERO' },
];

// Columnas reales de la vista (para /sync/describe cuando corre con fixtures).
const SOLICITUDES_COLUMNS = [
  { name: 'nro_solicitud', dataType: 'int', maxLength: null, precision: 10, scale: 0, nullable: false },
  { name: 'emision', dataType: 'smalldatetime', maxLength: null, precision: null, scale: null, nullable: false },
  { name: 'entrega', dataType: 'smalldatetime', maxLength: null, precision: null, scale: null, nullable: false },
  { name: 'co_cli', dataType: 'char', maxLength: 10, precision: null, scale: null, nullable: false },
  { name: 'cli_des', dataType: 'varchar', maxLength: 100, precision: null, scale: null, nullable: false },
  { name: 'co_art', dataType: 'char', maxLength: 30, precision: null, scale: null, nullable: false },
  { name: 'art_des', dataType: 'varchar', maxLength: 120, precision: null, scale: null, nullable: false },
  { name: 'pendiente', dataType: 'decimal', maxLength: null, precision: 18, scale: 5, nullable: false },
  { name: 'uni_venta', dataType: 'char', maxLength: 6, precision: null, scale: null, nullable: false },
  { name: 'relacion_empaque', dataType: 'decimal', maxLength: null, precision: 18, scale: 5, nullable: false },
  { name: 'kg', dataType: 'decimal', maxLength: null, precision: 18, scale: 5, nullable: false },
  { name: 'Stock_03', dataType: 'decimal', maxLength: null, precision: 38, scale: 5, nullable: true },
  { name: 'Stock_9999', dataType: 'decimal', maxLength: null, precision: 38, scale: 5, nullable: true },
  { name: 'Stock_68', dataType: 'decimal', maxLength: null, precision: 38, scale: 5, nullable: true },
  { name: 'Stock_PTP', dataType: 'decimal', maxLength: null, precision: 38, scale: 5, nullable: true },
  { name: 'vendedor', dataType: 'varchar', maxLength: 100, precision: null, scale: null, nullable: true },
  { name: 'tipo_cliente', dataType: 'varchar', maxLength: 60, precision: null, scale: null, nullable: true },
  { name: 'status_cotizacion', dataType: 'char', maxLength: 1, precision: null, scale: null, nullable: true },
  { name: 'cantidad', dataType: 'decimal', maxLength: null, precision: 18, scale: 5, nullable: true },
  { name: 'almacen', dataType: 'char', maxLength: 6, precision: null, scale: null, nullable: true },
];

@Injectable()
export class FixturesProfitAdapter implements ProfitAdapter {
  readonly dialect = 'fixtures' as const;

  async testConnection(): Promise<ProfitConnectionTest> {
    return { connected: true, message: 'Modo fixtures: sin conexión real a Profit' };
  }

  async listViews(): Promise<string[]> {
    return ['fixtures.Solicitudes_Pendientes_Clientes'];
  }

  async describeView(_viewName: string) {
    return SOLICITUDES_COLUMNS;
  }

  async select(viewName: string, _params: Record<string, unknown>, limit: number): Promise<Record<string, unknown>[]> {
    // PTP es un almacén nuevo en Profit: en fixtures existe con 0 existencia.
    return datasetFor(viewName)
      .slice(0, limit)
      .map((row) => ({ ...row, Stock_PTP: row.Stock_PTP ?? 0 }));
  }

  // En fixtures la consulta ampliada devuelve el mismo dataset determinista,
  // salvo las consultas con fuente propia: forecast (`forecast`) y estado de
  // cuenta (`docum_cc` / `Documentos_Pendientes`).
  async selectQuery(
    sqlText: string,
    limit: number,
    params: Record<string, unknown> = {},
  ): Promise<Record<string, unknown>[]> {
    const lower = sqlText.toLowerCase();
    if (lower.includes('dbo.tasas')) return [{ tasa: FIXTURE_EXCHANGE_RATE, fecha: new Date() }];
    if (lower.includes('dbo.forecast')) return forecastRows(params, limit);
    // Despachos por artículo y bloque de semana (plan de producción): el
    // marcador va antes del bloque genérico de `reng_nde`.
    if (lower.includes('nexo:sales_weekly')) return salesWeekly(params, limit);
    // Analítica comercial de Pedidos (pestaña «Ventas»).
    if (lower.includes('nexo:sales_analytics_monthly')) return analyticsMonthly(params, limit);
    if (lower.includes('nexo:sales_analytics_billing')) return analyticsBilling(params, limit);
    if (lower.includes('nexo:sales_analytics_products')) return analyticsProducts(params, limit);
    if (lower.includes('nexo:sales_analytics_daily')) return analyticsDaily(params, limit);
    // Disponibilidad: ventas por artículo de los últimos 90 días (Stock/día).
    // Va antes de `reng_nde` porque la consulta usa esa tabla.
    if (lower.includes('nexo:availability_sales')) return availabilitySales(params, limit);
    // Ficha 360 de clientes (volumen, facturación y surtido del segmento).
    // Va antes de `reng_nde` porque la consulta de volumen usa esa tabla.
    if (lower.includes('nexo:customer_insights_products')) return customerInsightRows(params, limit);
    if (lower.includes('nexo:customer_insights_billing')) return customerInsightBilling(params, limit);
    if (lower.includes('nexo:customer_insights_similar')) return customerInsightSimilar(params, limit);
    // Monto y cobranza de la ficha 360. La última compra reutiliza los totales
    // por nota (ya ordenados por fecha descendente).
    if (lower.includes('nexo:customer_last_purchase')) return customerNoteRows(params, 1);
    if (lower.includes('nexo:customer_insights_payments')) return customerInsightPayments(params);
    // Detalle de notas de entrega con su pedido de origen (ficha 360).
    if (lower.includes('nexo:customer_notes_totals')) return customerNoteRows(params, limit);
    if (lower.includes('nexo:customer_notes_orders')) return customerNoteOrders(params, limit);
    if (lower.includes('nexo:customer_notes_items')) return customerNoteItems(params, limit);
    if (lower.includes('nexo:customer_notes_invoices')) return customerNoteInvoices(params, limit);
    // Catálogo completo de clientes y ventas por cliente (módulo Clientes).
    // Van antes de `reng_nde` porque la consulta de ventas usa esa tabla.
    if (lower.includes('nexo:customer_catalog')) return customerCatalog(limit);
    if (lower.includes('nexo:customer_sales')) return customerSales(params, limit);
    // Desviación por cliente: producto × cliente × mes.
    if (lower.includes('nexo:customer_products')) return customerProductSales(params, limit);
    // Meta por cliente: kg por cliente y mes de los 3 meses cerrados.
    if (lower.includes('nexo:customer_sales_monthly')) return customerSalesMonthly(params, limit);
    // Catálogo de vendedores para vincular usuarios (Usuarios → Vendedor).
    if (lower.includes('nexo:seller_catalog')) {
      return FIXTURE_SELLERS.slice(0, limit).map((seller) => ({ code: seller.code, name: seller.name }));
    }
    // Vendedor vs Forecast: se detecta por el marcador del SELECT y va antes
    // del bloque genérico de `reng_nde`.
    if (lower.includes('nexo:seller_name')) return sellerNameFixture(params, limit);
    if (lower.includes('nexo:seller_products')) return sellerProductsFixture(params, limit);
    if (lower.includes('nexo:seller_portfolio')) return sellerPortfolio(limit);
    if (lower.includes('nexo:seller_sales_monthly')) return sellerSalesMonthly(params, limit);
    if (lower.includes('nexo:seller_sales_daily')) return sellerSalesDaily(params, limit);
    // Cobranza y vencido: en fixtures no hay recibos; se devuelve vacío para
    // que la ficha muestre «sin cobros» en vez de datos de otra consulta.
    if (lower.includes('nexo:seller_collection')) return [];
    if (lower.includes('nexo:seller_overdue')) return [];
    // Reconciliación de pedidos: se detecta por el marcador del SELECT.
    if (lower.includes('order_lifecycle_header')) return lifecycleHeaders(params, limit);
    if (lower.includes('order_lifecycle_pending')) return lifecyclePending(params, limit);
    if (lower.includes('order_lifecycle_lines')) return lifecycleLines(params, limit);
    // En fixtures no hay pedidos de Profit ni notas de entrega: las consultas
    // devuelven vacío para que el modo desarrollo no cierre pedidos por error.
    if (lower.includes('order_lifecycle_pedidos')) return [];
    if (lower.includes('order_lifecycle_notes')) return [];
    // Documento de nota de entrega: en fixtures no hay notas reales.
    if (lower.includes('nexo:delivery_note_numbers')) return [];
    if (lower.includes('nexo:delivery_note_header')) return [];
    if (lower.includes('nexo:delivery_note_lines')) return [];
    if (lower.includes('reng_nde')) {
      // Desglose por cliente × artículo de un día (modal «Desglose del día»).
      if (lower.includes('nexo:daily_customer_products')) return dailyCustomerProducts(params, limit);
      // Desglose por artículo del día (panel «Ventas del día»).
      if (lower.includes('nexo:daily_products')) return salesDailyProducts(params, limit);
      // Serie diaria (la consulta agrupa por `CAST(f.fec_emis AS date)`) vs
      // agregado mensual por artículo.
      return lower.includes('as fecha') ? salesDaily(params, limit) : salesMonthly(params, limit);
    }
    if (lower.includes('nexo:statement_notes')) return statementNotes(params, limit);
    if (lower.includes('nexo:statement_client')) return statementClient(params, limit);
    if (lower.includes('cartera_notas')) return statementSummaryNotes(params, limit);
    if (lower.includes('cartera_resumen')) return statementSummaries(params, limit);
    // Cuentas por cobrar: se detecta por el marcador y va antes del bloque
    // genérico de `docum_cc` (la consulta también menciona esa tabla).
    if (lower.includes('nexo:receivables_pending_notes')) {
      return FIXTURE_RECEIVABLES_PENDING_NOTES.slice(0, limit);
    }
    if (lower.includes('nexo:receivables_docs')) return FIXTURE_RECEIVABLES_DOCS.slice(0, limit);
    if (lower.includes('nexo:receivables_collected_docs')) {
      return FIXTURE_RECEIVABLES_COLLECTED_DOCS.slice(0, limit);
    }
    // El marcador de aging contiene el de payments: va primero.
    if (lower.includes('nexo:receivables_payments_aging')) {
      return FIXTURE_RECEIVABLES_PAYMENT_AGING.slice(0, limit);
    }
    if (lower.includes('nexo:receivables_payments')) {
      return FIXTURE_RECEIVABLES_PAYMENTS.slice(0, limit);
    }
    if (lower.includes('docum_cc') || lower.includes('documentos_pendientes')) {
      return statementRows(params, limit);
    }
    return SOLICITUDES.slice(0, limit);
  }

  // Usuarios de desarrollo (equivalentes a `VUSUARIOS`). La contraseña de
  // fixtures es siempre `nexo`: nunca se usa en producción y queda claro que
  // no hay contraseñas reales en este modo.
  async authenticateUser(profitCode: string, password: string): Promise<string | null> {
    const code = profitCode.trim().toUpperCase();
    if (password !== FIXTURE_PASSWORD) return null;
    return FIXTURE_USERS.some((user) => user.code === code) ? code : null;
  }

  async listUsers(): Promise<ProfitUserRef[]> {
    return FIXTURE_USERS;
  }
}

// Escritura en fixtures: mueve la entrega del pedido en memoria para que el
// flujo completo (endpoint → Profit → sync local) sea verificable sin Profit.
// Devuelve las mismas piezas que el adaptador real (anterior/nueva).
// Se comparte el registro de bloqueos (`aux01`) entre llamadas.
const LOCKED_ORDERS = new Set<number>();

export function fixtureUpdateOrderDateLock(
  orderNumber: string,
  locked: boolean,
): { affected: number } {
  const number = Number(orderNumber);
  const exists = SOLICITUDES.some((row) => Number(row.nro_solicitud) === number);
  if (!exists) return { affected: 0 };
  if (locked) LOCKED_ORDERS.add(number);
  else LOCKED_ORDERS.delete(number);
  return { affected: 1 };
}

export function fixtureIsOrderLocked(orderNumber: string): boolean {
  return LOCKED_ORDERS.has(Number(orderNumber));
}

export function fixtureUpdateOrderDeliveryDate(
  orderNumber: string,
  date: string,
): { affected: number; previousDate: string | null; nextDate: string | null } {
  const number = Number(orderNumber);
  // Un pedido bloqueado en Profit no acepta cambios de fecha.
  if (LOCKED_ORDERS.has(number)) return { affected: 0, previousDate: null, nextDate: null };
  const rows = SOLICITUDES.filter((row) => Number(row.nro_solicitud) === number);
  if (rows.length === 0) return { affected: 0, previousDate: null, nextDate: null };
  const previousDate = rows[0]?.entrega ? String(rows[0].entrega).slice(0, 10) : null;
  for (const row of rows) row.entrega = date;
  return { affected: 1, previousDate, nextDate: date };
}

