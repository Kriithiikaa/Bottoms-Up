export type DateBucket = 'today' | 'tomorrow' | 'later';

export const parseEventDate = (iso?: string): Date | null => {
  if (!iso) return null;
  const parts = iso.split('-').map((p) => parseInt(p, 10));
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    const [y, m, d] = parts;
    // Create a local midnight date to avoid timezone shifts when formatting.
    return new Date(y, m - 1, d);
  }
  const fallback = new Date(iso);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
};

export const formatEventDate = (iso?: string, opts?: { includeAllDay?: boolean }): string => {
  const d = parseEventDate(iso);
  if (!d) return 'Time TBD';
  try {
    const dateText = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', weekday: 'short' });
    if (opts?.includeAllDay === false) return dateText;
    return `${dateText} • All day`;
  } catch (e) {
    return 'Time TBD';
  }
};

export const getDateBucket = (iso?: string): DateBucket => {
  const d = parseEventDate(iso);
  if (!d) return 'later';
  try {
    const now = new Date();
    const md = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const mn = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.round((md.getTime() - mn.getTime()) / (24 * 60 * 60 * 1000));
    if (diff === 0) return 'today';
    if (diff === 1) return 'tomorrow';
    return 'later';
  } catch (e) {
    return 'later';
  }
};

export const isSameCalendarDay = (iso?: string | null, compareDate: Date = new Date()): boolean => {
  const d = parseEventDate(iso || undefined);
  if (!d) return false;
  return (
    d.getFullYear() === compareDate.getFullYear() &&
    d.getMonth() === compareDate.getMonth() &&
    d.getDate() === compareDate.getDate()
  );
};
