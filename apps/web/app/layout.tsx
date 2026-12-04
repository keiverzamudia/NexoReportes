import type { Metadata, Viewport } from 'next';
import { Anton, Asap } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { NavigationProgress } from '../components/NavigationProgress';
import { Providers } from './providers';

// Tipografías de la Guía de Identidad Gráfica Corpoagro:
//   · Asap  → tipografía principal (interfaz y textos).
//   · Anton → tipografía secundaria, solo para display (títulos y cifras).
const asap = Asap({
  subsets: ['latin'],
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
  style: ['normal', 'italic'],
  variable: '--font-asap',
});

const anton = Anton({
  subsets: ['latin'],
  display: 'swap',
  weight: '400',
  variable: '--font-anton',
});

export const metadata: Metadata = {
  title: 'Corpoagro — Gestión de producción',
  description:
    'Sistema de gestión de producción de Corpoagro (Nutrición Animal): inventarios, pedidos, despacho, PCP (llegadas de clientes) y reportes sincronizados con Profit.',
  applicationName: 'Corpoagro',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'Corpoagro',
    statusBarStyle: 'default',
  },
  formatDetection: { telephone: false, date: false, address: false, email: false },
  other: { 'apple-mobile-web-app-capable': 'yes' },
  openGraph: {
    title: 'Corpoagro — Gestión de producción',
    description: 'Inventarios, pedidos, despacho, PCP (llegadas) y reportes sincronizados con Profit.',
    images: [{ url: '/brand/corpoagro-og.jpg', width: 1200, height: 630, alt: 'Corpoagro' }],
    locale: 'es_VE',
    type: 'website',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#003366',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${asap.variable} ${anton.variable}`}>
      <body>
        <Script id="nexo-install-capture" strategy="beforeInteractive">
          {`window.__nexoInstallPrompt=null;window.addEventListener('beforeinstallprompt',function(event){event.preventDefault();window.__nexoInstallPrompt=event;window.dispatchEvent(new Event('nexo-install-available'));});`}
        </Script>
        <Providers>{children}</Providers>
        <NavigationProgress />
      </body>
    </html>
  );
}
