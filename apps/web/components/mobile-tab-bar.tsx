'use client';

// ============================================================
// Navegación inferior para teléfono.
//
// En escritorio el AppNav mantiene la barra de píldoras; en móvil esa barra
// obliga a desplazar en horizontal y deja módulos fuera de la vista. Aquí se
// muestran los primeros como pestañas fijas y el resto en una hoja que sube
// desde abajo, respetando el área segura de iOS.
// ============================================================

import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { LayoutGrid, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { InstallAppButton, useInstallAvailable } from './install-app-button';
import { cx } from './ui';

export interface MobileTabLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

const MAX_TABS = 4;

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileTabBar({ links, pathname }: { links: MobileTabLink[]; pathname: string }) {
  const [open, setOpen] = useState(false);
  const installAvailable = useInstallAvailable();

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const capped = links.length > MAX_TABS + 1;
  const showMore = capped || installAvailable;
  const tabs = capped ? links.slice(0, MAX_TABS) : links;
  const overflowActive =
    links.some((link) => isActivePath(pathname, link.href)) && !tabs.some((link) => isActivePath(pathname, link.href));

  return (
    <>
      <nav
        aria-label="Módulos"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant/40 bg-surface-container-lowest/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        <ul className="mx-auto flex w-full max-w-xl items-stretch">
          {tabs.map(({ href, label, icon: Icon }) => {
            const active = isActivePath(pathname, href);
            return (
              <li key={href} className="min-w-0 flex-1">
                <Link
                  href={href}
                  prefetch
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'relative flex min-h-[3.5rem] flex-col items-center justify-center gap-1 px-0.5 pb-1 pt-2 text-[10px] font-semibold leading-none transition-colors',
                    active ? 'text-primary' : 'text-on-surface-variant active:text-primary',
                  )}
                >
                  {active && <span aria-hidden className="absolute inset-x-4 top-0 h-0.5 rounded-pill bg-primary" />}
                  <Icon aria-hidden className={cx('size-5', active && 'stroke-[2.4]')} />
                  <span className="w-full truncate text-center">{label}</span>
                </Link>
              </li>
            );
          })}
          {showMore && (
            <li className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={open}
                className={cx(
                  'relative flex min-h-[3.5rem] w-full flex-col items-center justify-center gap-1 px-0.5 pb-1 pt-2 text-[10px] font-semibold leading-none transition-colors',
                  overflowActive || open ? 'text-primary' : 'text-on-surface-variant active:text-primary',
                )}
              >
                {(overflowActive || open) && (
                  <span aria-hidden className="absolute inset-x-4 top-0 h-0.5 rounded-pill bg-primary" />
                )}
                <LayoutGrid aria-hidden className={cx('size-5', (overflowActive || open) && 'stroke-[2.4]')} />
                <span className="w-full truncate text-center">Más</span>
              </button>
            </li>
          )}
        </ul>
      </nav>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Cerrar módulos"
            onClick={() => setOpen(false)}
            className="absolute inset-0 h-full w-full bg-on-surface/45 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Todos los módulos"
            className="animate-sheet-up absolute inset-x-0 bottom-0 max-h-[82dvh] overflow-y-auto rounded-t-[1.75rem] border-t border-outline-variant/40 bg-surface-container-lowest px-space-lg pt-space-md shadow-hero"
            style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
          >
            <div aria-hidden className="mx-auto mb-space-md h-1 w-10 rounded-pill bg-outline-variant/60" />
            <div className="mb-space-md flex items-center justify-between">
              <p className="font-display text-title-md uppercase tracking-wide text-primary">Módulos</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar"
                className="inline-flex size-9 items-center justify-center rounded-xl border border-outline-variant/40 text-on-surface-variant transition-colors active:bg-surface-container-low"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
            <InstallAppButton />
            <div className="grid grid-cols-3 gap-space-sm">
              {links.map(({ href, label, icon: Icon }) => {
                const active = isActivePath(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    prefetch
                    onClick={() => setOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cx(
                      'flex min-h-[5.5rem] flex-col items-center justify-center gap-space-xs rounded-2xl border px-space-xs py-space-sm text-center text-label-sm font-semibold transition-colors',
                      active
                        ? 'border-primary-container/30 bg-primary-fixed/60 text-primary'
                        : 'border-outline-variant/35 bg-surface-container-low/60 text-on-surface-variant active:bg-surface-container',
                    )}
                  >
                    <Icon aria-hidden className="size-5" />
                    <span className="line-clamp-2 leading-tight">{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
