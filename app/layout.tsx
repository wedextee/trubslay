import type { Metadata, Viewport } from 'next';
import { Inter, Unbounded } from 'next/font/google';
import './globals.css';
import { MusicFx } from '@/components/music-fx';
import { SoundFx } from '@/components/sound-fx';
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
  'Премия «Трубы Slay 2026»: 20 номинаций, по одному голосу в каждой, победители объявляются только в конце.';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: { default: 'Трубы Slay 2026', template: '%s — Трубы Slay 2026' },
  description,
  openGraph: {
    type: 'website',
    locale: 'ru_RU',
    siteName: 'Трубы Slay 2026',
    title: 'Трубы Slay 2026',
    description,
    url: '/',
  },
  twitter: { card: 'summary_large_image', title: 'Трубы Slay 2026', description },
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
        <SoundFx />
        <MusicFx />
        <SiteHeader />
        {children}
        <footer className="safe-bottom mx-auto mt-20 max-w-6xl px-4 pb-6 text-xs text-white/35">
          Трубы Slay 2026 · премия компании · голоса не показываются до объявления результатов
        </footer>
      </body>
    </html>
  );
}
