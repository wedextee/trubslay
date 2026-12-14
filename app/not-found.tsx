import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="font-display text-6xl font-extrabold text-neon/25">404</p>
      <h1 className="mt-4 font-display text-2xl font-extrabold uppercase">Такой страницы нет</h1>
      <p className="mt-3 text-sm text-white/50">Возможно, ссылка устарела или в ней опечатка.</p>
      <Link
        href="/"
        className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-neon px-6 font-semibold text-ink"
      >
        На главную
      </Link>
    </main>
  );
}
