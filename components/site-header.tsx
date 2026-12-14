import Link from 'next/link';
import { logout } from '@/app/auth/actions';
import { MusicToggle } from '@/components/music-toggle';
import { SoundToggle } from '@/components/sound-toggle';
import { getUser, isAdmin } from '@/lib/auth';

const navLink = 'inline-flex min-h-11 items-center rounded-full px-3 text-sm text-white/70 hover:text-white';

export async function SiteHeader() {
  const user = await getUser();

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-ink/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4">
        <Link
          href="/"
          className="font-display text-sm font-medium uppercase tracking-[0.1em] sm:tracking-[0.18em]"
        >
          Трубы&nbsp;<span className="text-neon">Slay</span>
          <span className="hidden min-[420px]:inline">&nbsp;2026</span>
        </Link>

        <nav className="flex items-center gap-1">
          {/* итоги видят только админы */}
          {isAdmin(user?.email) && (
            <Link href="/results" className={navLink}>
              Итоги
            </Link>
          )}
          {isAdmin(user?.email) && (
            <Link href="/admin" className={navLink}>
              Админка
            </Link>
          )}
          <MusicToggle />
          <SoundToggle />
          {user ? (
            <form action={logout}>
              <button type="submit" className={navLink}>
                Выйти
              </button>
            </form>
          ) : (
            <Link
              href="/auth"
              className="inline-flex min-h-11 items-center rounded-full border border-neon/40 px-4 text-sm text-neon"
            >
              Войти
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
