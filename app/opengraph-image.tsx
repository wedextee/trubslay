import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const alt = 'Трубы Slay 2026 — премия компании';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Russo One (OFL, лежит в assets) — с кириллицей: без своего шрифта satori рисует квадратики
async function loadFont() {
  const buf = await readFile(join(process.cwd(), 'assets', 'RussoOne-Regular.ttf'));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

export default async function OpengraphImage() {
  const font = await loadFont();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#07070a',
          padding: '64px 72px',
          fontFamily: 'Russo',
          color: '#f2f2f5',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: -220,
            right: -160,
            width: 700,
            height: 700,
            borderRadius: 9999,
            background: 'radial-gradient(circle, rgba(201,255,74,0.24) 0%, rgba(201,255,74,0.05) 50%, rgba(7,7,10,0) 72%)',
          }}
        />

        <div style={{ display: 'flex', fontSize: 24, letterSpacing: 7, color: '#c9ff4a' }}>
          ПРЕМИЯ КОМПАНИИ · 20 НОМИНАЦИЙ
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', fontSize: 150, lineHeight: 0.95 }}>ТРУБЫ</div>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              fontSize: 150,
              lineHeight: 0.95,
              color: '#c9ff4a',
            }}
          >
            SLAY
            <span style={{ fontSize: 72, color: '#f2f2f5', marginLeft: 28 }}>2026</span>
          </div>
        </div>

        <div style={{ display: 'flex', fontSize: 28, color: 'rgba(242,242,245,0.55)' }}>
          Голосуй за своих. Победителей объявим в конце.
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: 'Russo', data: font, weight: 400, style: 'normal' }],
    },
  );
}
