import type { Metadata, Viewport } from 'next';
import { Inter, Unbounded } from 'next/font/google';
import './globals.css';
import { SiteHeader } from '@/components/site-header';

const display = Unbounded({
  subsets: ['latin', 'cyrillic'],
  weight: ['500', '800'],
  variable: '--font-unbounded',
  display: 'swap',
});

const sans = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-inter',
  display: 'swap',
});

const description =
  'Премия «Трубы Slay»: 20 номинаций, по одному голосу в каждой, победители объявляются только в конце.';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: { default: 'Трубы Slay', template: '%s — Трубы Slay' },
  description,
  openGraph: {
    type: 'website',
    locale: 'ru_RU',
    siteName: 'Трубы Slay',
    title: 'Трубы Slay',
    description,
    url: '/',
  },
  twitter: { card: 'summary_large_image', title: 'Трубы Slay', description },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#07070a',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" data-scroll-behavior="smooth" className={`${display.variable} ${sans.variable}`}>
      <body className="antialiased">
        <SiteHeader />
        {children}
        <footer className="safe-bottom mx-auto mt-20 max-w-6xl px-4 pb-6 text-xs text-white/35">
          Трубы Slay · премия компании · голоса не показываются до объявления результатов
        </footer>
      </body>
    </html>
  );
}
