'use client';

// ============================================================
// Aviso sutil de «versión nueva».
//
// Detecta cambios de compilación del frontend (`/build-info`) o de la versión
// del sistema (`/api/system/meta`). No recarga sola: el usuario decide, para
// no perder un formulario a medio llenar. Al actualizar refresca el service
// worker, borra solo las cachés `nexo-*` y recarga.
// ============================================================

import { RefreshCw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const POLL_MS = 3 * 60_000;
const DISMISS_KEY = 'nexo-update-postponed';

interface Stamp {
  build: string | null;
  version: string | null;
}

function stampKey(stamp: Stamp): string {
  return `${stamp.version ?? ''}|${stamp.build ?? ''}`;
}

function readDismissed(): string | null {
  try {
    return window.localStorage.getItem(DISMISS_KEY);
  } catch {
    return null;
  }
}

function rememberDismissed(key: string): void {
  try {
    window.localStorage.setItem(DISMISS_KEY, key);
  } catch {
    // Modo privado o almacenamiento bloqueado: el aviso puede reaparecer.
  }
}

async function readStamp(): Promise<Stamp | null> {
  try {
    const [buildResponse, metaResponse] = await Promise.all([
      fetch('/build-info', { cache: 'no-store' }),
      fetch('/api/system/meta', { cache: 'no-store', credentials: 'include' }),
    ]);
    if (!buildResponse.ok && !metaResponse.ok) return null;
    const build = buildResponse.ok ? ((await buildResponse.json()) as { stamp?: string | null }).stamp ?? null : null;
    const version = metaResponse.ok ? ((await metaResponse.json()) as { version?: string }).version ?? null : null;
    return { build, version };
  } catch {
    return null;
  }
}

async function clearAppCaches(): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('nexo-')).map((key) => caches.delete(key)));
  } catch {
    // Sin acceso a CacheStorage se continúa con la recarga normal.
  }
}

export function UpdateNotice() {
  const [pending, setPending] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // En modo estricto React monta el efecto dos veces: la referencia conserva
  // la huella entre ambos montajes y evita un aviso falso.
  const baselineRef = useRef<string | null>(null);

  useEffect(() => {
    let stopped = false;
    let probing = false;

    async function check() {
      if (stopped || probing) return;
      if (document.visibilityState !== 'visible' || !navigator.onLine) return;
      probing = true;
      const stamp = await readStamp();
      probing = false;
      if (!stamp || stopped) return;

      const key = stampKey(stamp);
      // Sin ninguna señal (ni huella ni versión) no hay nada que comparar.
      if (!stamp.build && !stamp.version) return;

      if (!baselineRef.current) {
        baselineRef.current = key;
        return;
      }
      if (key === baselineRef.current) return;

      baselineRef.current = key;
      if (readDismissed() !== key) setPending(key);
    }

    void check();
    const timer = window.setInterval(check, POLL_MS);
    const onFocus = () => {
      if (document.visibilityState === 'visible') void check();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);

    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, []);

  if (!pending) return null;

  async function refresh() {
    setRefreshing(true);
    try {
      const registration = await navigator.serviceWorker?.getRegistration();
      await registration?.update();
    } catch {
      // Si el service worker no responde, la recarga sigue siendo válida.
    }
    await clearAppCaches();
    window.location.reload();
  }

  function postpone() {
    if (pending) rememberDismissed(pending);
    setPending(null);
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-center gap-space-sm rounded-2xl border border-primary-container/25 bg-surface-container-lowest/95 px-space-md py-space-sm shadow-lift backdrop-blur md:inset-x-auto md:bottom-4 md:right-4 md:mx-0"
    >
      <span aria-hidden className="relative flex size-2.5 shrink-0">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-secondary-container opacity-60" />
        <span className="relative inline-flex size-2.5 rounded-full bg-secondary-container" />
      </span>
      <p className="min-w-0 flex-1 text-label-md font-semibold text-primary">Hay una versión nueva</p>
      <button
        type="button"
        onClick={refresh}
        disabled={refreshing}
        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-pill bg-primary-container px-space-sm text-label-md font-bold text-on-primary transition-opacity active:opacity-90 disabled:opacity-60"
      >
        <RefreshCw aria-hidden className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`} />
        {refreshing ? 'Actualizando…' : 'Actualizar'}
      </button>
      <button
        type="button"
        onClick={postpone}
        aria-label="Posponer actualización"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors active:bg-surface-container-low"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}
