/** Безопасный внутренний путь после входа: только относительный, без // и /\, не на /auth (иначе цикл редиректов). */
export function safeNext(raw?: string | null): string {
  if (!raw) return '/';
  const v = raw.trim();
  if (!v.startsWith('/') || v.startsWith('//') || v.startsWith('/\\')) return '/';
  if (v.includes('\\') || /[\u0000-\u001f\u007f]/.test(v)) return '/';
  if (v.startsWith('/auth')) return '/';
  return v.slice(0, 512);
}
