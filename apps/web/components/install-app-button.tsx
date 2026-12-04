'use client';

// ============================================================
// Instalación de la app en el teléfono.
//
// iOS no permite instalar desde código: el botón abre el instructivo de
// Safari (Compartir → Añadir a pantalla de inicio). En Android/Chrome se usa
// el diálogo nativo (`beforeinstallprompt`), capturado antes de hidratar en
// `layout.tsx`. Cuando la app ya corre instalada (standalone) no se muestra.
// ============================================================

import { ChevronRight, Download, Share, SquarePlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __nexoInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return (
    iosStandalone ||
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches
  );
}

function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  // iPadOS 13+ se presenta como Mac; se distingue por el táctil.
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
}

function useInstallController() {
  const [mounted, setMounted] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    setMounted(true);
    setIos(isIOSDevice());
    setInstalled(isStandalone());
    setPrompt(window.__nexoInstallPrompt ?? null);

    const syncInstalled = () => setInstalled(isStandalone());
    const onAvailable = () => setPrompt(window.__nexoInstallPrompt ?? null);
    const onInstalled = () => {
      setInstalled(true);
      setPrompt(null);
    };

    const standaloneMedia = window.matchMedia('(display-mode: standalone)');
    const fullscreenMedia = window.matchMedia('(display-mode: fullscreen)');
    standaloneMedia.addEventListener('change', syncInstalled);
    fullscreenMedia.addEventListener('change', syncInstalled);
    window.addEventListener('nexo-install-available', onAvailable);
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      standaloneMedia.removeEventListener('change', syncInstalled);
      fullscreenMedia.removeEventListener('change', syncInstalled);
      window.removeEventListener('nexo-install-available', onAvailable);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  return { mounted, installed, ios, prompt };
}

/** true solo cuando el botón tiene algo útil que ofrecer en este dispositivo. */
export function useInstallAvailable(): boolean {
  const { mounted, installed, ios, prompt } = useInstallController();
  return mounted && !installed && (ios || Boolean(prompt));
}

export function InstallAppButton() {
  const { mounted, installed, ios, prompt } = useInstallController();
  const [open, setOpen] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);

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

  if (!mounted || installed || justInstalled || (!ios && !prompt)) return null;

  async function install() {
    if (prompt) {
      await prompt.prompt();
      await prompt.userChoice;
      window.__nexoInstallPrompt = null;
      setJustInstalled(true);
      return;
    }
    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={install}
        className="mb-space-md flex w-full items-center gap-space-sm rounded-2xl border border-primary-container/25 bg-primary-fixed/50 px-space-md py-space-sm text-left transition-colors active:bg-primary-fixed"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-container text-on-primary">
          <Download aria-hidden className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-label-md font-bold text-primary">Instalar app</span>
          <span className="block truncate text-label-sm normal-case text-on-surface-variant">
            Acceso directo en tu teléfono
          </span>
        </span>
        <ChevronRight aria-hidden className="size-4 shrink-0 text-primary" />
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-on-surface/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-space-md">
          <button
            type="button"
            aria-label="Cerrar instructivo de instalación"
            onClick={() => setOpen(false)}
            className="absolute inset-0 h-full w-full"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-app-title"
            className="animate-sheet-up relative w-full max-w-md rounded-t-[1.75rem] border border-outline-variant/40 bg-surface-container-lowest p-space-lg shadow-hero sm:rounded-2xl"
            style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
          >
            <div className="mb-space-md flex items-start justify-between gap-space-md">
              <div>
                <h2 id="install-app-title" className="font-display text-title-md uppercase tracking-wide text-primary">
                  Instalar Corpoagro
                </h2>
                <p className="mt-1 text-body-sm text-on-surface-variant">
                  {ios
                    ? 'En iPhone se instala desde Safari en tres pasos.'
                    : 'Abre el menú del navegador y elige «Instalar aplicación».'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-outline-variant/40 text-on-surface-variant active:bg-surface-container-low"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>

            {ios ? (
              <ol className="flex flex-col gap-space-sm">
                <li className="flex items-start gap-space-sm rounded-xl bg-surface-container-low px-space-md py-space-sm">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-container text-on-primary">
                    <Share aria-hidden className="size-4" />
                  </span>
                  <span className="text-body-md text-on-surface">
                    Toca <strong>Compartir</strong> en la barra de Safari (cuadrado con flecha hacia arriba).
                  </span>
                </li>
                <li className="flex items-start gap-space-sm rounded-xl bg-surface-container-low px-space-md py-space-sm">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-container text-on-primary">
                    <SquarePlus aria-hidden className="size-4" />
                  </span>
                  <span className="text-body-md text-on-surface">
                    Elige <strong>Añadir a pantalla de inicio</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-space-sm rounded-xl bg-surface-container-low px-space-md py-space-sm">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary-container font-display text-primary">
                    3
                  </span>
                  <span className="text-body-md text-on-surface">
                    Confirma con <strong>Añadir</strong>. El ícono aparecerá como una app.
                  </span>
                </li>
              </ol>
            ) : (
              <p className="rounded-xl bg-surface-container-low px-space-md py-space-sm text-body-md text-on-surface">
                Abre el menú <strong>⋮</strong> del navegador y elige <strong>Instalar aplicación</strong> o{' '}
                <strong>Añadir a pantalla de inicio</strong>.
              </p>
            )}

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-space-lg flex h-10 w-full items-center justify-center rounded-xl bg-primary-container text-body-md font-semibold text-on-primary active:opacity-90"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
