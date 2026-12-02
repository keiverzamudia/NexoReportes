'use client';

// ============================================================
// Selector de modo de CXC. No es una pestaña de ruta: cambia el dataset y
// todo el tablero. El estado vive en la página para que ambos modos compartan
// el mismo punto de entrada.
// ============================================================

import type { ReceivablesView } from '@nexo/contracts';
import { Card, Segmented } from '../ui';

export type CxcMode = 'cartera' | 'ventas';

const OPTIONS: Array<{ value: CxcMode; label: string }> = [
  { value: 'cartera', label: 'Cartera' },
  { value: 'ventas', label: 'Ventas + cartera' },
];

const CARTERA_VIEW_OPTIONS: Array<{ value: ReceivablesView; label: string }> = [
  { value: 'por_cobrar', label: 'Por cobrar' },
  { value: 'cobrado', label: 'Cobrado' },
];

export function CxcModeSwitch({
  mode,
  onChange,
  carteraView = 'por_cobrar',
  onCarteraViewChange,
}: {
  mode: CxcMode;
  onChange: (mode: CxcMode) => void;
  carteraView?: ReceivablesView;
  onCarteraViewChange?: (view: ReceivablesView) => void;
}) {
  return (
    <Card className="flex flex-col gap-space-sm border-outline-variant/30 bg-surface-container-lowest/80 px-space-md py-space-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-space-md">
        <div className="flex flex-wrap items-center gap-space-sm">
          <span className="text-label-sm font-semibold uppercase tracking-wide text-outline">Modo</span>
          <Segmented
            ariaLabel="Modo de la vista de Cuentas por cobrar"
            value={mode}
            onChange={onChange}
            options={OPTIONS}
          />
        </div>
        {mode === 'cartera' && onCarteraViewChange && (
          <div className="flex flex-wrap items-center gap-space-sm border-l border-outline-variant/40 pl-space-md">
            <span className="text-label-sm font-semibold uppercase tracking-wide text-outline">Vista</span>
            <Segmented
              ariaLabel="Alternar entre cuentas por cobrar y lo cobrado"
              value={carteraView}
              onChange={onCarteraViewChange}
              options={CARTERA_VIEW_OPTIONS}
            />
          </div>
        )}
      </div>
      <p className="text-label-sm normal-case text-on-surface-variant">
        {mode === 'cartera'
          ? carteraView === 'cobrado'
            ? 'Cobranza del año en curso por antigüedad al cobrar.'
            : 'Saldos, mora y cobranza de hoy.'
          : 'Venta del año cruzada con la deuda de hoy.'}
      </p>
    </Card>
  );
}
