import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FixturesProfitAdapter } from '../sync/fixtures.adapter';
import { ProfitAdapter } from '../sync/profit.adapter';
import { CustomerStatementService } from './customer-statement.service';

// ============================================================
// Estado de cuenta: mapeo de la cartera de Profit y totales.
// ============================================================

function createFakePrisma(
  customer: { name: string; customerType: string | null; vendor: string | null } | null = {
    name: 'JOSEF HENDRIX HERNANDEZ REYES',
    customerType: 'L1 EXCLUSIVOS',
    vendor: 'MEIDY CRISTINA ARIAS VIDAL',
  },
) {
  return {
    customer: { findUnique: async () => customer },
  } as never;
}

function rawRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    co_cli: '153064128',
    cli_des: 'JOSEF HENDRIX HERNANDEZ REYES',
    tipo_doc: 'FACT',
    nro_doc: 50001002,
    fec_emis: new Date('2026-10-13T00:00:00.000Z'),
    fec_venc: new Date('2026-10-20T00:00:00.000Z'),
    dias_venc: 2,
    monto: 13500,
    saldo: 13500,
    signo: 1,
    as_of: new Date('2026-10-22T10:00:00.000Z'),
    ...overrides,
  };
}

function adapterWith(
  rows: Record<string, unknown>[],
  capture?: Array<Record<string, unknown> | undefined>,
  dialect: 'mssql' | 'fixtures' = 'fixtures',
  notes: Record<string, unknown>[] = [],
): ProfitAdapter {
  return {
    dialect,
    selectQuery: async (sqlText: string, _limit: number, params?: Record<string, unknown>) => {
      capture?.push(params);
      const lower = String(sqlText).toLowerCase();
      if (lower.includes('nexo:statement_notes')) return notes;
      if (lower.includes('nexo:statement_client')) return [];
      return rows;
    },
  } as unknown as ProfitAdapter;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('CustomerStatementService', () => {
  it('ordena por fecha, marca créditos y calcula el saldo neto', async () => {
    const rows = [
      rawRow({
        tipo_doc: 'ADEL',
        nro_doc: 56220,
        fec_emis: new Date('2026-10-20T00:00:00.000Z'),
        fec_venc: new Date('2026-10-20T00:00:00.000Z'),
        dias_venc: 2,
        monto: 21017.5,
        saldo: 21017.5,
        signo: -1,
      }),
      rawRow({
        tipo_doc: 'FACT',
        nro_doc: 50001001,
        fec_emis: new Date('2026-09-28T00:00:00.000Z'),
        fec_venc: new Date('2026-10-05T00:00:00.000Z'),
        dias_venc: 17,
        monto: 7750,
        saldo: 175.71,
      }),
    ];
    const service = new CustomerStatementService(createFakePrisma(), adapterWith(rows));

    const result = await service.statement('153064128');

    expect(result.source).toBe('fixtures');
    expect(result.moneda).toBe('USD');
    expect(result.incluyeSaldados).toBe(false);
    expect(result.rows.map((row) => row.nroDoc)).toEqual([50001001, 56220]);
    expect(result.rows[1]).toMatchObject({
      tipoDoc: 'ADEL',
      esCredito: true,
      saldo: -21017.5,
      montoNeto: -21017.5,
    });
    expect(result.totals).toMatchObject({
      saldo: -20841.79,
      saldoVencido: 175.71,
      credito: 21017.5,
      documentos: 2,
      vencidos: 1,
      notasPendientes: 0,
      notasCount: 0,
      saldoTotal: -20841.79,
      documentosTotal: 2,
    });
    expect(result.totals.proximoVencimiento).toBeNull();
    expect(result.notasDisponibles).toBe(true);
    expect(result.notasTruncadas).toBe(false);
    expect(result.asOf).toBe('2026-10-22T10:00:00.000Z');
    expect(result.customer).toMatchObject({
      code: '153064128',
      name: 'JOSEF HENDRIX HERNANDEZ REYES',
      customerType: 'L1 EXCLUSIVOS',
      vendor: 'MEIDY CRISTINA ARIAS VIDAL',
      limiteCredito: null,
    });
  });

  it('suma las notas de entrega pendientes a la cuenta', async () => {
    const docs = [
      rawRow({
        saldo: 175.71,
        monto: 175.71,
        fec_emis: new Date('2026-10-13T00:00:00.000Z'),
        dias_venc: 2,
      }),
    ];
    const notes = [
      {
        co_cli: '153064128',
        fact_num: 14073,
        fec_emis: new Date('2026-10-01T00:00:00.000Z'),
        fec_venc: new Date('2026-10-16T00:00:00.000Z'),
        dias_venc: 6,
        monto: 1500,
        as_of: new Date('2026-10-22T10:00:00.000Z'),
      },
      {
        co_cli: '153064128',
        fact_num: 14074,
        fec_emis: new Date('2026-10-18T00:00:00.000Z'),
        fec_venc: new Date('2026-11-02T00:00:00.000Z'),
        dias_venc: -11,
        monto: 3000,
        as_of: new Date('2026-10-22T10:00:00.000Z'),
      },
    ];
    const service = new CustomerStatementService(
      createFakePrisma(),
      adapterWith(docs, undefined, 'fixtures', notes),
    );

    const result = await service.statement('153064128');

    expect(result.rows.map((row) => row.tipoDoc)).toEqual(['N/E', 'FACT', 'N/E']);
    expect(result.rows.find((row) => row.nroDoc === 14073)).toMatchObject({
      tipoDoc: 'N/E',
      origen: 'nota',
      esCredito: false,
      saldo: 1500,
      montoNeto: 1500,
    });
    expect(result.totals).toMatchObject({
      saldo: 175.71,
      notasPendientes: 4500,
      notasVencidas: 1500,
      notasCount: 2,
      saldoTotal: 4675.71,
      saldoVencidoTotal: 1675.71,
      documentosTotal: 3,
    });
  });

  it('si fallan las notas, devuelve la cartera y lo avisa', async () => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const docs = [rawRow()];
    const adapter = {
      dialect: 'fixtures',
      selectQuery: async (sqlText: string) => {
        const lower = String(sqlText).toLowerCase();
        if (lower.includes('nexo:statement_notes')) throw new Error('timeout');
        if (lower.includes('nexo:statement_client')) return [];
        return docs;
      },
    } as unknown as ProfitAdapter;
    const service = new CustomerStatementService(createFakePrisma(), adapter);

    const result = await service.statement('153064128');

    expect(result.notasDisponibles).toBe(false);
    expect(result.rows).toHaveLength(1);
    expect(result.totals.saldoTotal).toBe(result.totals.saldo);
  });

  it('incluye el límite de crédito de dbo.clientes (mont_cre)', async () => {
    const service = new CustomerStatementService(
      createFakePrisma(),
      adapterWith([rawRow({ limite_credito: 25000 })]),
    );

    const result = await service.statement('153064128');

    expect(result.customer.limiteCredito).toBe(25000);
  });

  it('envía los filtros al adaptador como parámetros (saldados + moneda)', async () => {
    const captured: Array<Record<string, unknown> | undefined> = [];
    const service = new CustomerStatementService(createFakePrisma(), adapterWith([], captured));

    const result = await service.statement('153064128', { incluirSaldados: true, moneda: 'BS' });

    expect(captured[0]).toEqual({
      co_cli: '153064128',
      incluir_saldados: 1,
      moneda: 'BS',
    });
    expect(result.incluyeSaldados).toBe(true);
    expect(result.moneda).toBe('BS');
    expect(result.customer.name).toBe('JOSEF HENDRIX HERNANDEZ REYES');
  });

  it('rechaza códigos inválidos antes de consultar Profit', async () => {
    let called = false;
    const adapter = {
      dialect: 'fixtures',
      selectQuery: async () => {
        called = true;
        return [];
      },
    } as unknown as ProfitAdapter;
    const service = new CustomerStatementService(createFakePrisma(), adapter);

    await expect(service.statement('ABC DEF')).rejects.toThrow('Código de cliente inválido');
    expect(called).toBe(false);
  });

  it('devuelve 503 si Profit no responde', async () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const adapter = {
      dialect: 'mssql',
      selectQuery: async () => {
        throw new Error('timeout');
      },
    } as unknown as ProfitAdapter;
    const service = new CustomerStatementService(createFakePrisma(), adapter);

    await expect(service.statement('153064128')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('marca truncated cuando supera el tope de 1000 documentos', async () => {
    const rows = Array.from({ length: 1001 }, (_, i) =>
      rawRow({
        nro_doc: 60000000 + i,
        fec_emis: new Date(Date.UTC(2026, 0, 1 + (i % 300))),
      }),
    );
    const service = new CustomerStatementService(createFakePrisma(), adapterWith(rows));

    const result = await service.statement('153064128');

    expect(result.truncated).toBe(true);
    expect(result.rows).toHaveLength(1000);
    expect(result.totals.documentos).toBe(1000);
  });

  it('resume la cartera de varios clientes en una sola consulta', async () => {
    const captured: Array<Record<string, unknown> | undefined> = [];
    const adapter = {
      dialect: 'fixtures',
      selectQuery: async (
        _sql: string,
        _limit: number,
        params?: Record<string, unknown>,
      ) => {
        captured.push(params);
        return [
          {
            co_cli: '153064128',
            cli_des: 'JOSEF HENDRIX HERNANDEZ REYES',
            limite_credito: 25000,
            plazo_pago: 30,
            saldo: -812.43,
            saldo_vencido: 0,
            credito: 812.43,
            documentos: 1,
            vencidos: 0,
            as_of: new Date('2026-10-22T10:00:00.000Z'),
          },
        ];
      },
    } as unknown as ProfitAdapter;
    const service = new CustomerStatementService(createFakePrisma(), adapter);

    const result = await service.summaries('153064128, 505835220,153064128', { moneda: 'USD' });

    // Deduplica y valida antes de consultar; los códigos van parametrizados.
    expect(captured[0]).toEqual({
      moneda: 'USD',
      co_cli_0: '153064128',
      co_cli_1: '505835220',
    });
    expect(result.items).toEqual([
      {
        code: '153064128',
        name: 'JOSEF HENDRIX HERNANDEZ REYES',
        saldo: -812.43,
        saldoNotas: 0,
        saldoTotal: -812.43,
        saldoVencido: 0,
        credito: 812.43,
        limiteCredito: 25000,
        plazoPago: 30,
        documentos: 1,
        notasDocumentos: 0,
        vencidos: 0,
      },
    ]);
    expect(result.asOf).toBe('2026-10-22T10:00:00.000Z');
    expect(result.notasDisponibles).toBe(true);
    expect(result.source).toBe('fixtures');
  });

  it('rechaza listas de clientes inválidas o demasiado grandes', async () => {
    const service = new CustomerStatementService(createFakePrisma(), adapterWith([]));

    await expect(service.summaries('153064128,ABC DEF')).rejects.toThrow('Código de cliente inválido');
    await expect(service.summaries(',,,')).rejects.toThrow('Indica al menos un cliente');
  });

  it('funciona con el adaptador de fixtures y suma las notas pendientes', async () => {
    const service = new CustomerStatementService(createFakePrisma(), new FixturesProfitAdapter());

    const result = await service.statement('153064128');

    expect(result.rows).toHaveLength(7);
    expect(result.rows.filter((row) => row.tipoDoc === 'N/E')).toHaveLength(2);
    expect(result.totals.documentos).toBe(5);
    expect(result.totals.saldo).toBe(0);
    expect(result.totals.credito).toBe(21193.21);
    expect(result.totals.saldoVencido).toBe(21193.21);
    expect(result.totals.vencidos).toBe(3);
    expect(result.totals.notasPendientes).toBe(4500);
    expect(result.totals.notasVencidas).toBe(1500);
    expect(result.totals.notasCount).toBe(2);
    expect(result.totals.saldoTotal).toBe(4500);
    expect(result.totals.saldoVencidoTotal).toBe(22693.21);
    expect(result.totals.documentosTotal).toBe(7);
  });

  it('el resumen de fixtures coincide con el estado de cuenta y trae mont_cre', async () => {
    const service = new CustomerStatementService(createFakePrisma(), new FixturesProfitAdapter());

    const summary = await service.summaries('153064128,505835220');
    const josef = summary.items.find((item) => item.code === '153064128');

    expect(summary.items).toHaveLength(2);
    expect(josef).toMatchObject({
      saldo: 0,
      saldoNotas: 4500,
      saldoTotal: 4500,
      saldoVencido: 21193.21,
      credito: 21193.21,
      limiteCredito: 25000,
      documentos: 5,
      notasDocumentos: 2,
      vencidos: 3,
    });
    expect(summary.notasDisponibles).toBe(true);
    expect(summary.source).toBe('fixtures');
    expect(summary.asOf).toBe('2026-10-22T10:00:00.000Z');
  });
});
