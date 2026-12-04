'use client';

import {
  RECEIVABLES_BUCKETS,
  ReceivablesBucketKey,
  ReceivablesClientRow,
  ReceivablesCurrency,
  ReceivablesDocumentRow,
  ReceivablesResponse,
} from '@nexo/contracts';
import { ChevronRight, AlertTriangle, ReceiptText, X } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import type { Column } from '../ui';
import { Badge, DataTable, EmptyState, cx } from '../ui';
import {
  BUCKET_COLORS,
  BUCKET_TEXT_COLORS,
  bucketAmount,
  bucketMeta,
  bucketTotalAmount,
  formatDays,
  formatPct,
  formatReceivablesMoney,
  formatStatementDate,
  paymentLabel,
} from '../../lib/receivables';

// ============================================================
// Tablas de CxC: resumen por cliente (con la matriz completa de tramos) y
// detalle por documento. La expansión del cliente reutiliza la misma
// respuesta del API, sin una consulta adicional por fila.
// ============================================================

export function BucketBadge({
  bucket,
  isCollected = false,
}: {
  bucket: ReceivablesBucketKey;
  isCollected?: boolean;
}) {
  const meta = bucketMeta(bucket);
  const label = isCollected && bucket === 'POR_VENCER' ? 'A tiempo' : meta.label;
  return (
    <span
      className="inline-flex items-center whitespace-nowrap rounded-pill px-2.5 py-1 text-label-sm font-bold"
      style={{ backgroundColor: `${BUCKET_COLORS[bucket]}18`, color: BUCKET_TEXT_COLORS[bucket] }}
    >
      {label}
    </span>
  );
}

function MoneyCell({ value, currency, tone }: { value: number; currency: ReceivablesCurrency; tone?: 'danger' | 'success' | 'muted' }) {
  if (!value) return <span className="text-outline">—</span>;
  return (
    <span
      className={cx(
        'tabular-nums',
        tone === 'danger' && 'font-bold text-error',
        tone === 'success' && 'font-semibold text-secondary',
        tone === 'muted' ? 'text-on-surface-variant' : !tone && 'text-on-surface',
      )}
    >
      {formatReceivablesMoney(value, currency)}
    </span>
  );
}

function OverdueBar({ pct }: { pct: number }) {
  const width = Math.max(0, Math.min(100, pct));
  const color = pct >= 80 ? '#dc2626' : pct >= 50 ? '#f59e0b' : '#10b981';
  return (
    <span className="flex min-w-[74px] flex-col gap-1">
      <span className="text-label-sm font-semibold tabular-nums text-on-surface-variant">{formatPct(pct)}</span>
      <span className="h-1.5 w-full overflow-hidden rounded-pill bg-surface-container-high">
        <span className="block h-full rounded-pill" style={{ width: `${width}%`, backgroundColor: color }} />
      </span>
    </span>
  );
}

function OnTimeBar({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-outline">—</span>;
  const width = Math.max(0, Math.min(100, pct));
  const color = pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : '#dc2626';
  return (
    <span className="flex min-w-[74px] flex-col gap-1">
      <span className="text-label-sm font-semibold tabular-nums text-on-surface-variant">{formatPct(pct)}</span>
      <span className="h-1.5 w-full overflow-hidden rounded-pill bg-surface-container-high">
        <span className="block h-full rounded-pill" style={{ width: `${width}%`, backgroundColor: color }} />
      </span>
    </span>
  );
}

function clientTitle(row: ReceivablesClientRow): string {
  return `${row.nombre} (${row.codigo})…`;
}

function clientMeta(row: ReceivablesClientRow): string {
  return [row.codigo, row.zonaLabel || row.zona, row.tipoClienteLabel || row.tipoCliente]
    .filter(Boolean)
    .join(' · ');
}

function bucketColumns(currency: ReceivablesCurrency, isCollected = false): Column<ReceivablesClientRow>[] {
  return RECEIVABLES_BUCKETS.map((bucket) => {
    const isPorVencer = isCollected && bucket.key === 'POR_VENCER';
    const header = isPorVencer ? 'A tiempo' : bucket.short;
    const title = isPorVencer ? 'Cobrado a tiempo' : bucket.label;
    return {
      key: bucket.key,
      header,
      align: 'right',
      kind: 'detail',
      className: 'min-w-[92px]',
      sortValue: (row) => bucketAmount(row, bucket.key),
      help: {
        id: bucket.key,
        title,
        short: isPorVencer ? 'Pagado al día o antes' : bucket.range,
        what: isCollected
          ? `Monto cobrado en el año en el tramo ${title.toLowerCase()}.`
          : `Monto de los documentos débito en el tramo ${bucket.label.toLowerCase()}.`,
      },
      render: (row) => {
        const value = bucketAmount(row, bucket.key);
        return value > 0 ? (
          <span className="font-semibold tabular-nums text-on-surface">{formatReceivablesMoney(value, currency)}</span>
        ) : (
          <span className="text-outline">—</span>
        );
      },
    };
  });
}

export function ReceivablesSummaryTable({
  report,
  currency,
  expandedKey,
  onToggle,
  showHelpRow,
}: {
  report: ReceivablesResponse;
  currency: ReceivablesCurrency;
  expandedKey: string | null;
  onToggle: (code: string) => void;
  showHelpRow: boolean;
}) {
  const isCollected = report.filtros.vista === 'cobrado';
  const columns = useMemo<Column<ReceivablesClientRow>[]>(() => {
    const buckets = bucketColumns(currency, isCollected);
    return [
      {
        key: 'cliente',
        header: 'Cliente',
        kind: 'id',
        sortValue: (row) => row.nombre,
        title: (row) => clientTitle(row),
        render: (row) => (
          <span className="flex min-w-[220px] max-w-[330px] flex-col gap-0.5">
            <span className="flex items-center gap-1.5">
              <span className="truncate font-semibold text-on-surface">{row.nombre}</span>
              {row.excedeLimite && (
                <span title="La cartera supera el límite de crédito" className="shrink-0 text-error">
                  <AlertTriangle aria-hidden className="size-3.5" />
                </span>
              )}
            </span>
            <span className="truncate text-label-sm normal-case text-on-surface-variant">{clientMeta(row)}</span>
          </span>
        ),
      },
      {
        key: 'vendedor',
        header: 'Vendedor',
        kind: 'field',
        sortValue: (row) => row.vendedor,
        title: (row) => row.vendedor,
        render: (row) => (
          <span className="block max-w-[150px] truncate text-on-surface-variant" title={row.vendedor}>
            {row.vendedor}
          </span>
        ),
      },
      {
        key: 'tipo',
        header: 'Tipo',
        kind: 'status',
        sortValue: (row) => row.tipoClienteLabel || row.tipoCliente,
        render: (row) =>
          row.tipoCliente ? (
            <Badge tone="primary">{row.tipoClienteLabel || row.tipoCliente}</Badge>
          ) : (
            <span className="text-outline">—</span>
          ),
      },
      {
        key: 'cartera',
        header: isCollected ? 'Cobrado año' : 'Cartera bruta',
        align: 'right',
        kind: 'metric',
        sortValue: (row) => row.cartera,
        help: {
          id: 'cartera',
          title: isCollected ? 'Cobrado este año' : 'Cartera bruta',
          short: isCollected ? 'Total cobrado en el año' : 'Deuda abierta',
          what: isCollected
            ? 'Suma de todos los cobros aplicados a facturas en el año en curso.'
            : 'Saldo de documentos débito abiertos, sin descontar adelantos.',
        },
        render: (row) =>
          row.cartera > 0 ? (
            <span className="font-bold tabular-nums text-primary">{formatReceivablesMoney(row.cartera, currency)}</span>
          ) : (
            <span className="text-outline">—</span>
          ),
      },
      ...buckets,
      {
        key: 'vencido',
        header: isCollected ? 'Cobrado vencido' : 'Vencido',
        align: 'right',
        kind: 'metric',
        sortValue: (row) => row.vencido,
        help: {
          id: 'vencido',
          title: isCollected ? 'Cobrado con mora' : 'Vencido',
          short: isCollected ? 'Pagado después de vencer' : 'Suma de los tramos',
          what: isCollected
            ? 'Suma de los cobros que se realizaron con días de atraso mayores que cero.'
            : 'Suma de los tramos con días vencidos mayores que cero.',
        },
        render: (row) => (
          <span className={cx('font-bold tabular-nums', row.vencido > 0 ? 'text-error' : 'text-outline')}>
            {row.vencido > 0 ? formatReceivablesMoney(row.vencido, currency) : '—'}
          </span>
        ),
      },
      {
        key: 'aFavor',
        header: isCollected ? 'Cobrado hoy' : 'A favor',
        align: 'right',
        kind: 'metric',
        className: 'min-w-[112px]',
        sortValue: (row) => row.aFavor,
        help: {
          id: 'aFavor',
          title: isCollected ? 'Cobrado hoy' : 'A favor',
          short: isCollected ? 'Abonos del día de hoy' : 'Adelantos y notas de crédito',
          what: isCollected
            ? 'Monto cobrado en la fecha de hoy para este cliente.'
            : 'Saldo de adelantos y notas de crédito; se resta para la cartera neta.',
        },
        render: (row) => <MoneyCell value={row.aFavor} currency={currency} tone="success" />,
      },
      {
        key: 'pctVencido',
        header: isCollected ? '% con mora' : '% vencido',
        align: 'right',
        kind: 'metric',
        sortValue: (row) => row.pctVencido,
        help: {
          id: 'pctVencido',
          title: isCollected ? '% cobrado con mora' : '% vencido',
          short: isCollected ? 'Participación del cobro tardío' : 'Participación de la mora',
          what: isCollected
            ? 'Porcentaje de lo cobrado en el año que entró después de la fecha de vencimiento.'
            : 'Porcentaje de la cartera bruta que está vencida.',
        },
        render: (row) => <OverdueBar pct={row.pctVencido} />,
      },
      {
        key: 'documentos',
        header: isCollected ? 'Cobros' : 'Docs',
        align: 'right',
        kind: 'field',
        sortValue: (row) => row.documentos,
        render: (row) => (
          <span className="flex flex-col text-right">
            <span className="font-semibold tabular-nums text-on-surface">{row.documentos}</span>
            {row.vencidos > 0 && (
              <span className="text-label-sm tabular-nums text-error">
                {row.vencidos} {isCollected ? 'con mora' : 'vencidos'}
              </span>
            )}
          </span>
        ),
      },
      {
        key: 'ultimoPago',
        header: 'Último pago',
        kind: 'field',
        sortValue: (row) => row.ultimoPago ?? '',
        help: {
          id: 'ultimoPago',
          title: 'Último pago',
          short: 'Último abono aplicado',
          what: 'Fecha del último recibo aplicado a una factura; los días son desde ese abono.',
        },
        render: (row) => (
          <span
            className={cx(
              'block max-w-[130px] truncate text-label-md',
              !row.ultimoPago || (row.diasSinPago ?? 0) > 30 ? 'font-semibold text-warning' : 'text-on-surface-variant',
            )}
          >
            {paymentLabel(row)}
          </span>
        ),
      },
      {
        key: 'cobrado90',
        header: 'Cobrado 90 d',
        align: 'right',
        kind: 'detail',
        sortValue: (row) => row.cobrado90,
        help: {
          id: 'cobrado90',
          title: 'Cobrado 90 días',
          short: 'Abonos recientes',
          what: 'Abonos aplicados a facturas en los últimos 90 días; no incluye adelantos.',
        },
        render: (row) => <MoneyCell value={row.cobrado90} currency={currency} tone="muted" />,
      },
      {
        key: 'cobrado12m',
        header: isCollected ? 'Deuda actual' : 'Cobrado 12 m',
        align: 'right',
        kind: 'detail',
        sortValue: (row) => (isCollected ? row.neto : row.cobrado12m),
        help: {
          id: 'cobrado12m',
          title: isCollected ? 'Deuda actual hoy' : 'Cobrado 12 meses',
          short: isCollected ? 'Saldo pendiente hoy' : 'Abonos de los últimos 12 meses',
          what: isCollected
            ? 'Cartera abierta hoy en Profit para este cliente.'
            : 'Abonos aplicados a facturas en los últimos 12 meses; no incluye adelantos ni notas de crédito.',
        },
        render: (row) => (
          <MoneyCell
            value={isCollected ? row.neto : row.cobrado12m}
            currency={currency}
            tone="muted"
          />
        ),
      },
      {
        key: 'pctCobranzaATiempo',
        header: '% a tiempo',
        align: 'right',
        kind: 'metric',
        sortValue: (row) => row.pctCobranzaATiempo ?? -1,
        help: {
          id: 'pctCobranzaATiempo',
          title: '% de cobranza a tiempo',
          short: 'Cobrado antes del vencimiento',
          what: 'Porcentaje del monto cobrado que se aplicó en la fecha de vencimiento o antes. Se pondera por monto.',
        },
        render: (row) => <OnTimeBar pct={row.pctCobranzaATiempo} />,
      },
      {
        key: 'accion',
        header: '',
        align: 'right',
        kind: 'action',
        render: (row) => (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onToggle(row.codigo);
            }}
            aria-expanded={expandedKey === row.codigo}
            className="inline-flex items-center gap-space-2xs whitespace-nowrap rounded-pill border border-outline-variant/50 px-2.5 py-1 text-label-md font-semibold text-primary-container transition-colors hover:bg-surface-container-low"
          >
            <ChevronRight aria-hidden className="size-4" />
            {isCollected ? 'Cobros' : 'Documentos'}
          </button>
        ),
      },
    ];
  }, [currency, expandedKey, onToggle, isCollected]);

  const totals = report.totals;
  const totalCols = columns.length;

  const footer = (
    <tr className="border-t border-outline-variant/40 bg-surface-container-low text-label-md font-bold">
      <td className="sticky left-0 z-[1] border-r border-outline-variant/25 bg-surface-container-low px-space-sm py-2.5 text-primary">
        Total · {totals.clientes} {isCollected ? 'con cobros' : 'con saldo'}
      </td>
      <td className="px-space-sm py-2.5" />
      <td className="px-space-sm py-2.5" />
      <td className="px-space-sm py-2.5 text-right tabular-nums text-primary">{formatReceivablesMoney(totals.cartera, currency)}</td>
      {RECEIVABLES_BUCKETS.map((bucket) => {
        const value = bucketTotalAmount(totals, bucket.key);
        return (
          <td key={bucket.key} className="px-space-sm py-2.5 text-right tabular-nums text-on-surface-variant">
            {value > 0 ? formatReceivablesMoney(value, currency) : '—'}
          </td>
        );
      })}
      <td className="px-space-sm py-2.5 text-right tabular-nums text-error">{formatReceivablesMoney(totals.vencido, currency)}</td>
      <td className="whitespace-nowrap px-space-sm py-2.5 text-right tabular-nums text-secondary">{formatReceivablesMoney(totals.aFavor, currency)}</td>
      <td className="px-space-sm py-2.5 text-right tabular-nums text-on-surface-variant">{formatPct(totals.pctVencido)}</td>
      <td className="px-space-sm py-2.5 text-right tabular-nums text-on-surface-variant">{totals.documentos}</td>
      <td className="px-space-sm py-2.5" />
      <td className="px-space-sm py-2.5 text-right tabular-nums text-on-surface-variant">{formatReceivablesMoney(totals.cobrado90, currency)}</td>
      <td className="px-space-sm py-2.5 text-right tabular-nums text-on-surface-variant">
        {formatReceivablesMoney(isCollected ? totals.neto : totals.cobrado12m, currency)}
      </td>
      <td className="px-space-sm py-2.5 text-right tabular-nums text-on-surface-variant">
        {totals.pctCobranzaATiempo === null ? '—' : formatPct(totals.pctCobranzaATiempo)}
      </td>
      <td className="px-space-sm py-2.5" />
      {Array.from({ length: totalCols - (13 + RECEIVABLES_BUCKETS.length) }).map((_, index) => (
        <td key={`extra-${index}`} className="px-space-sm py-2.5" />
      ))}
    </tr>
  );

  const selectedClient = useMemo(
    () => (expandedKey ? report.clientes.find((row) => row.codigo === expandedKey) ?? null : null),
    [expandedKey, report.clientes],
  );

  return (
    <>
      <DataTable
        columns={columns}
        rows={report.clientes}
        rowKey={(row) => row.codigo}
        defaultSortKey="cartera"
        defaultSortDir="desc"
        maxHeightClass="md:max-h-[min(64vh,820px)]"
        onRowClick={(row) => onToggle(row.codigo)}
        showHelpRow={showHelpRow}
        footer={footer}
        mobileSummary={
          isCollected ? (
            <span>
              {totals.clientesConDeuda} con cobros · {formatReceivablesMoney(totals.cartera, currency)} cobrado ·{' '}
              {formatReceivablesMoney(totals.porVencer, currency)} a tiempo
            </span>
          ) : (
            <span>
              {totals.clientesConDeuda} con deuda · {formatReceivablesMoney(totals.cartera, currency)} bruto ·{' '}
              {formatReceivablesMoney(totals.vencido, currency)} vencido
            </span>
          )
        }
        empty={
          <EmptyState
            icon={ReceiptText}
            title={isCollected ? 'Sin cobros en el año para estos filtros' : 'Sin cartera para estos filtros'}
            description={
              isCollected
                ? 'Prueba cambiando el cliente, el vendedor o el rango de fechas de cobro.'
                : 'Prueba cambiando el cliente, el vendedor o la moneda; si desmarcas «Solo vencido» también aparecen los documentos por vencer.'
            }
          />
        }
      />
      {selectedClient && (
        <ClientDocumentsModal
          report={report}
          currency={currency}
          client={selectedClient}
          onClose={() => onToggle(selectedClient.codigo)}
        />
      )}
    </>
  );
}

function ClientDocumentsModal({
  report,
  currency,
  client,
  onClose,
}: {
  report: ReceivablesResponse;
  currency: ReceivablesCurrency;
  client: ReceivablesClientRow;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const isCollected = report.filtros.vista === 'cobrado';
  const docs = report.documentos.filter((doc) => doc.clienteCodigo === client.codigo);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const meta = (
    isCollected
      ? [
          `Cobrado este año ${formatReceivablesMoney(client.cartera, currency)}`,
          `Cobrado hoy ${formatReceivablesMoney(client.aFavor, currency)}`,
          `A tiempo ${formatReceivablesMoney(client.porVencer, currency)}`,
          `Con mora ${formatReceivablesMoney(client.vencido, currency)}`,
          client.pctCobranzaATiempo !== null ? `${formatPct(client.pctCobranzaATiempo)} a tiempo` : null,
          `Deuda actual ${formatReceivablesMoney(client.neto, currency)}`,
        ]
      : [
          `Cartera ${formatReceivablesMoney(client.cartera, currency)}`,
          `A favor ${formatReceivablesMoney(client.aFavor, currency)}`,
          `Neto ${formatReceivablesMoney(client.neto, currency)}`,
          `Cobrado 12 m ${formatReceivablesMoney(client.cobrado12m, currency)}`,
          client.pctCobranzaATiempo !== null ? `${formatPct(client.pctCobranzaATiempo)} a tiempo` : null,
          client.plazoPago !== null && client.plazoPago > 0 ? `Plazo ${client.plazoPago} d` : null,
          currency === 'USD' && client.limiteCredito !== null && client.limiteCredito > 0
            ? `Límite USD ${formatReceivablesMoney(client.limiteCredito, 'USD')}`
            : null,
        ]
  )
    .filter(Boolean)
    .join(' · ');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-on-surface/40 p-0 backdrop-blur-xs sm:items-center sm:p-space-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cxc-client-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-sm:animate-sheet-up flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-t-2xl border border-outline-variant/40 bg-surface-container-lowest shadow-elevated sm:max-h-[88vh] sm:rounded-2xl">
        <div className="flex items-start justify-between gap-space-md border-b border-outline-variant/30 px-space-lg py-space-md">
          <div className="min-w-0">
            <h2 id="cxc-client-modal-title" className="truncate text-title-md font-bold text-primary">
              {client.nombre}{' '}
              <span className="font-normal text-on-surface-variant">· {client.codigo}</span>
            </h2>
            <p className="mt-1 text-label-sm text-on-surface-variant">
              {client.vendedor} · {clientMeta(client)}
            </p>
            <p className="mt-1 text-label-sm font-medium text-on-surface">{meta}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle del cliente"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-outline-variant/40 text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-primary"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-space-lg">
          {docs.length === 0 ? (
            <p className="rounded-lg bg-surface-container px-space-md py-space-sm text-body-md text-on-surface-variant">
              {isCollected
                ? 'No hay cobros aplicados a facturas en el año para los filtros actuales.'
                : 'No hay documentos débito en la lista actual. Si el cliente tiene adelantos, el saldo a favor está en el resumen.'}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-outline-variant/30 bg-surface-container-lowest">
              <table className="w-full min-w-[720px] border-collapse text-label-md">
                <thead className="sticky top-0 z-[1] bg-surface-container-low">
                  <tr className="border-b border-outline-variant/30 text-left text-label-sm uppercase tracking-wide text-outline">
                    {isCollected && <th className="px-space-sm py-2">Recibo</th>}
                    <th className="px-space-sm py-2">Tipo</th>
                    <th className="px-space-sm py-2">Nro doc</th>
                    <th className="px-space-sm py-2">Emisión</th>
                    <th className="px-space-sm py-2">Vencimiento</th>
                    {isCollected && <th className="px-space-sm py-2">Fecha cobro</th>}
                    <th className="px-space-sm py-2 text-right">{isCollected ? 'Días al cobrar' : 'Días'}</th>
                    <th className="px-space-sm py-2">Tramo</th>
                    <th className="px-space-sm py-2 text-right">{isCollected ? 'Monto cobrado' : 'Saldo'}</th>
                    <th className="px-space-sm py-2 text-right">Monto original</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {docs.map((doc, idx) => (
                    <tr key={`${doc.nroRecibo ?? idx}-${doc.tipoDoc}-${doc.nroDoc}`} className="hover:bg-surface-container-low/50">
                      {isCollected && (
                        <td className="px-space-sm py-2 font-semibold tabular-nums text-on-surface">
                          {doc.nroRecibo ?? '—'}
                        </td>
                      )}
                      <td className="px-space-sm py-2">
                        <Badge tone={doc.esCredito ? 'success' : doc.tipoDoc === 'FACT' ? 'primary' : doc.tipoDoc === 'N/E' ? 'warning' : 'muted'}>
                          {doc.tipoDoc}
                        </Badge>
                      </td>
                      <td className="px-space-sm py-2 font-semibold tabular-nums text-primary">{doc.nroDoc}</td>
                      <td className="px-space-sm py-2 tabular-nums text-on-surface-variant">{formatStatementDate(doc.fechaEmision)}</td>
                      <td className="px-space-sm py-2 tabular-nums text-on-surface-variant">{formatStatementDate(doc.fechaVencimiento)}</td>
                      {isCollected && (
                        <td className="px-space-sm py-2 font-semibold tabular-nums text-on-surface">
                          {formatStatementDate(doc.fechaCobro ?? null)}
                        </td>
                      )}
                      <td className="px-space-sm py-2 text-right tabular-nums">
                        {doc.esCredito ? '—' : formatDays(doc.diasVencimiento)}
                      </td>
                      <td className="px-space-sm py-2">
                        {doc.esCredito ? (
                          <Badge tone="success">A favor</Badge>
                        ) : doc.tramo ? (
                          <BucketBadge bucket={doc.tramo} isCollected={isCollected} />
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className={cx('px-space-sm py-2 text-right font-semibold tabular-nums', doc.esCredito ? 'text-secondary' : 'text-on-surface')}>
                        {doc.esCredito ? '-' : ''}
                        {formatReceivablesMoney(doc.saldo, currency)}
                      </td>
                      <td className="px-space-sm py-2 text-right tabular-nums text-on-surface-variant">
                        {doc.montoOriginal === null ? '—' : formatReceivablesMoney(doc.montoOriginal, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ReceivablesDocumentsTable({
  report,
  currency,
  showHelpRow,
}: {
  report: ReceivablesResponse;
  currency: ReceivablesCurrency;
  showHelpRow: boolean;
}) {
  const isCollected = report.filtros.vista === 'cobrado';
  const columns = useMemo<Column<ReceivablesDocumentRow>[]>(() => {
    const bucketCols: Column<ReceivablesDocumentRow>[] = RECEIVABLES_BUCKETS.map((bucket) => ({
      key: `doc-${bucket.key}`,
      header: isCollected && bucket.key === 'POR_VENCER' ? 'A tiempo' : bucket.short,
      align: 'right',
      kind: 'detail',
      className: 'min-w-[88px]',
      sortValue: (row) => (row.tramo === bucket.key ? row.saldo : 0),
      render: (row) =>
        row.tramo === bucket.key ? (
          <span className="font-semibold tabular-nums text-on-surface">{formatReceivablesMoney(row.saldo, currency)}</span>
        ) : (
          <span className="text-outline">—</span>
        ),
    }));

    const reciboCol: Column<ReceivablesDocumentRow>[] = isCollected
      ? [
          {
            key: 'nroRecibo',
            header: 'Recibo',
            kind: 'field',
            sortValue: (row) => row.nroRecibo ?? 0,
            render: (row) => (
              <span className="font-semibold tabular-nums text-on-surface">{row.nroRecibo ?? '—'}</span>
            ),
          },
        ]
      : [];

    const cobroCol: Column<ReceivablesDocumentRow>[] = isCollected
      ? [
          {
            key: 'fechaCobro',
            header: 'Fecha cobro',
            kind: 'field',
            sortValue: (row) => row.fechaCobro ?? '',
            render: (row) => (
              <span className="font-semibold tabular-nums text-on-surface">
                {formatStatementDate(row.fechaCobro ?? null)}
              </span>
            ),
          },
        ]
      : [];

    return [
      {
        key: 'cliente',
        header: 'Cliente',
        kind: 'id',
        sortValue: (row) => row.clienteNombre,
        render: (row) => (
          <span className="flex min-w-[210px] max-w-[300px] flex-col gap-0.5">
            <span className="truncate font-semibold text-on-surface">{row.clienteNombre}</span>
            <span className="text-label-sm normal-case text-on-surface-variant">{row.clienteCodigo}</span>
          </span>
        ),
      },
      ...reciboCol,
      {
        key: 'tipoDoc',
        header: 'Tipo Doc',
        kind: 'status',
        sortValue: (row) => row.tipoDoc,
        render: (row) => (
          <Badge tone={row.esCredito ? 'success' : row.tipoDoc === 'FACT' ? 'primary' : row.tipoDoc === 'N/E' ? 'warning' : 'muted'}>
            {row.tipoDoc}
          </Badge>
        ),
      },
      {
        key: 'nroDoc',
        header: 'Nº doc',
        kind: 'field',
        sortValue: (row) => row.nroDoc,
        render: (row) => <span className="font-semibold tabular-nums text-primary">{row.nroDoc}</span>,
      },
      {
        key: 'emision',
        header: 'Emisión',
        kind: 'field',
        sortValue: (row) => row.fechaEmision ?? '',
        render: (row) => <span className="tabular-nums">{formatStatementDate(row.fechaEmision)}</span>,
      },
      {
        key: 'vencimiento',
        header: 'Vencimiento',
        kind: 'field',
        sortValue: (row) => row.fechaVencimiento ?? '',
        render: (row) => <span className="tabular-nums">{formatStatementDate(row.fechaVencimiento)}</span>,
      },
      ...cobroCol,
      {
        key: 'dias',
        header: isCollected ? 'Días al cobrar' : 'Días',
        align: 'right',
        kind: 'status',
        sortValue: (row) => (row.esCredito ? -99999 : row.diasVencimiento),
        render: (row) =>
          row.esCredito ? (
            <span className="text-outline">—</span>
          ) : (
            <span
              className={cx(
                'font-semibold tabular-nums',
                row.diasVencimiento > 0 ? 'text-error' : 'text-on-surface-variant',
              )}
            >
              {formatDays(row.diasVencimiento)}
            </span>
          ),
      },
      {
        key: 'saldo',
        header: isCollected ? 'Monto cobrado' : 'Saldo',
        align: 'right',
        kind: 'metric',
        sortValue: (row) => row.saldo,
        render: (row) => (
          <span className={cx('font-bold tabular-nums', row.esCredito ? 'text-secondary' : 'text-on-surface')}>
            {row.esCredito ? '-' : ''}
            {formatReceivablesMoney(row.saldo, currency)}
          </span>
        ),
      },
      {
        key: 'tramo',
        header: 'Tramo',
        kind: 'status',
        sortValue: (row) => (row.tramo ? bucketMeta(row.tramo).label : 'A favor'),
        render: (row) =>
          row.esCredito ? (
            <Badge tone="success">A favor</Badge>
          ) : row.tramo ? (
            <BucketBadge bucket={row.tramo} isCollected={isCollected} />
          ) : (
            <span className="text-outline">—</span>
          ),
      },
      ...bucketCols,
      {
        key: 'vencido',
        header: isCollected ? 'Cobrado con mora' : 'Vencido',
        align: 'right',
        kind: 'metric',
        sortValue: (row) => (row.esCredito || row.diasVencimiento <= 0 ? 0 : row.saldo),
        render: (row) =>
          row.esCredito || row.diasVencimiento <= 0 ? (
            <span className="text-outline">—</span>
          ) : (
            <span className="font-bold tabular-nums text-error">{formatReceivablesMoney(row.saldo, currency)}</span>
          ),
      },
      {
        key: 'montoOriginal',
        header: 'Monto original',
        align: 'right',
        kind: 'detail',
        sortValue: (row) => row.montoOriginal ?? 0,
        render: (row) => (
          <span className="tabular-nums text-on-surface-variant">
            {row.montoOriginal === null ? '—' : formatReceivablesMoney(row.montoOriginal, currency)}
          </span>
        ),
      },
      {
        key: 'vendedor',
        header: 'Vendedor',
        kind: 'field',
        sortValue: (row) => row.vendedor,
        render: (row) => (
          <span className="block max-w-[150px] truncate text-on-surface-variant" title={row.vendedor}>
            {row.vendedor || '—'}
          </span>
        ),
      },
    ];
  }, [currency, isCollected]);

  return (
    <DataTable
      columns={columns}
      rows={report.documentos}
      rowKey={(row) => `${row.clienteCodigo}-${row.nroRecibo ?? ''}-${row.tipoDoc}-${row.nroDoc}`}
      defaultSortKey="dias"
      defaultSortDir="desc"
      maxHeightClass="md:max-h-[min(66vh,840px)]"
      showHelpRow={showHelpRow}
      mobileSummary={
        <span>
          {report.documentos.length} {isCollected ? 'cobro(s)' : 'documento(s)'} ·{' '}
          {formatReceivablesMoney(report.totals.cartera, currency)} {isCollected ? 'cobrado' : 'cartera'}
        </span>
      }
      empty={
        <EmptyState
          icon={ReceiptText}
          title={isCollected ? 'Sin cobros para estos filtros' : 'Sin documentos para estos filtros'}
          description={
            isCollected
              ? 'Cambia la búsqueda, el vendedor o el rango de fechas de cobro.'
              : 'Cambia la búsqueda o el vendedor; si esperabas ver adelantos, activa «Incluir a favor».'
          }
        />
      }
    />
  );
}
