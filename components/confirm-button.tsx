'use client';

import type { ReactNode } from 'react';

/** Кнопка submit с подтверждением — чтобы удаление не срабатывало от одного тапа. */
export function ConfirmButton({
  message,
  value,
  className = '',
  name = 'intent',
  children,
}: {
  message: string;
  value: string;
  className?: string;
  name?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      name={name}
      value={value}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
