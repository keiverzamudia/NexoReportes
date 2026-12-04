'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { LoadingOverlayProvider } from '../components/loading/LoadingOverlayProvider';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }));

  // Instalabilidad en Android: Chrome exige un service worker con `fetch`.
  // Solo se registra en HTTPS (o localhost); en HTTP el navegador lo ignora.
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const { protocol, hostname } = window.location;
    const secure = protocol === 'https:' || hostname === 'localhost' || hostname === '127.0.0.1';
    if (!secure) return;
    const register = () => {
      void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    };
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
    return () => window.removeEventListener('load', register);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <LoadingOverlayProvider>{children}</LoadingOverlayProvider>
    </QueryClientProvider>
  );
}
