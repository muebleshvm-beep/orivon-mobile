/**
 * Formateador genérico reutilizado más adelante por features/* — sin
 * dependencia de ningún endpoint todavía. Misma forma que
 * `frontend/src/lib/formatDate.ts` (auditoría Fase 0, §2), reescrito acá en
 * vez de importado para no acoplar mobile al bundle web.
 */
export function formatDate(iso: string, locale = 'es-CL'): string {
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}
