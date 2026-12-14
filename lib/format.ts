export type Phase = 'draft' | 'voting' | 'closed' | 'published';

export const PHASE_LABEL: Record<Phase, string> = {
  draft: 'Премия готовится',
  voting: 'Голосование открыто',
  closed: 'Голосование закрыто',
  published: 'Результаты объявлены',
};

/** Дата голосования по-русски.
 *  shortcut: всё время по Москве (UTC+3, без летнего), при переезде поправить здесь. */
export function endsAtText(iso: string | null) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Moscow',
  });
}

/** ISO → значение для <input type="datetime-local"> (по Москве). */
export function mskInputValue(iso: string | null) {
  if (!iso) return '';
  return new Date(new Date(iso).getTime() + 3 * 3600_000).toISOString().slice(0, 16);
}

/** Значение <input type="datetime-local"> (по Москве) → ISO. */
export function mskInputToIso(value: string) {
  const v = value.trim().slice(0, 16);
  return v ? new Date(`${v}:00+03:00`).toISOString() : null;
}
