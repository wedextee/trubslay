import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // фото номинанта до 4 МБ уходит в Supabase Storage через server action
  experimental: { serverActions: { bodySizeLimit: '5mb' } },
};

export default nextConfig;
