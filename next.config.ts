import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // фото номинанта до 4 МБ уходит в Supabase Storage через server action
  experimental: { serverActions: { bodySizeLimit: '5mb' } },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // сайт нельзя встраивать в чужие страницы (кликджэкинг)
          { key: 'X-Frame-Options', value: 'DENY' },
          // запретить браузеру угадывать тип файла (поддельные «картинки»)
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // не светить адрес страницы с ?code=… внешним сайтам
          { key: 'Referrer-Policy', value: 'same-origin' },
          // камера/микрофон/геолокация сайту не нужны
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
