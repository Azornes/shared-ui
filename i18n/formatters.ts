import type { SupportedLocale } from './types.ts';
import { getLocaleMetadata, DEFAULT_LOCALE } from './locales.ts';

export function resolveBcp47(locale?: SupportedLocale | string): string {
  const meta = getLocaleMetadata(locale || DEFAULT_LOCALE);
  return meta.bcp47;
}

export function formatNumber(
  value: number,
  options?: Intl.NumberFormatOptions,
  locale?: SupportedLocale | string
): string {
  const bcp47 = resolveBcp47(locale);
  try {
    return new Intl.NumberFormat(bcp47, options).format(value);
  } catch {
    return value.toLocaleString();
  }
}

export function parseFlexibleDate(date: Date | string | number): Date {
  if (date instanceof Date) return date;
  if (typeof date === 'number') return new Date(date);
  if (typeof date === 'string') {
    const trimmed = date.trim();
    const dmyMatch = trimmed.match(
      /^(\d{1,2})[./](\d{1,2})[./](\d{4})(?:[,\s]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/
    );
    if (dmyMatch) {
      const [, d, m, y, h, min, s] = dmyMatch;
      const parsed = new Date(
        Number(y),
        Number(m) - 1,
        Number(d),
        Number(h || 0),
        Number(min || 0),
        Number(s || 0)
      );
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return new Date(trimmed);
  }
  return new Date(NaN);
}

export function formatDate(
  date: Date | string | number,
  options?: Intl.DateTimeFormatOptions,
  locale?: SupportedLocale | string
): string {
  const d = parseFlexibleDate(date);
  if (isNaN(d.getTime())) return '';

  const bcp47 = resolveBcp47(locale);
  try {
    return new Intl.DateTimeFormat(
      bcp47,
      options || {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }
    ).format(d);
  } catch {
    return d.toLocaleString();
  }
}

export function formatRelativeTime(
  date: Date | string | number,
  locale?: SupportedLocale | string,
  baseDate?: Date | string | number
): string {
  const d = parseFlexibleDate(date);
  if (isNaN(d.getTime())) return '';

  const base = baseDate ? parseFlexibleDate(baseDate) : new Date();
  if (isNaN(base.getTime())) return '';

  const diffSec = Math.round((d.getTime() - base.getTime()) / 1000);
  const absDiff = Math.abs(diffSec);
  const bcp47 = resolveBcp47(locale);

  try {
    const rtf = new Intl.RelativeTimeFormat(bcp47, { numeric: 'auto' });

    if (absDiff < 45) {
      return rtf.format(0, 'second');
    }
    if (absDiff < 2700) {
      const mins = Math.round(diffSec / 60);
      return rtf.format(mins, 'minute');
    }
    if (absDiff < 79200) {
      const hours = Math.round(diffSec / 3600);
      return rtf.format(hours, 'hour');
    }
    if (absDiff < 2160000) {
      const days = Math.round(diffSec / 86400);
      return rtf.format(days, 'day');
    }
    if (absDiff < 27648000) {
      const months = Math.round(diffSec / 2592000);
      return rtf.format(months, 'month');
    }
    const years = Math.round(diffSec / 31536000);
    return rtf.format(years, 'year');
  } catch {
    return formatDate(d, undefined, locale);
  }
}

const DURATION_UNITS: Record<SupportedLocale, { s: string; m: string; h: string; d: string }> = {
  en: { s: 's', m: 'm', h: 'h', d: 'd' },
  pl: { s: 's', m: 'm', h: 'h', d: 'd' },
  de: { s: 's', m: 'm', h: 'Std.', d: 'T' },
  ar: { s: 'ث', m: 'د', h: 'س', d: 'ي' },
};

export function formatAge(seconds: number, locale?: SupportedLocale | string): string {
  const lang = (locale && locale in DURATION_UNITS ? locale : 'en') as SupportedLocale;
  const units = DURATION_UNITS[lang] || DURATION_UNITS.en;

  const s = Math.max(0, Math.floor(seconds));
  if (s < 60) return `${s}${units.s}`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}${units.m}`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  if (h < 24) return remM > 0 ? `${h}${units.h} ${remM}${units.m}` : `${h}${units.h}`;
  const d = Math.floor(h / 24);
  const remH = h % 24;
  return remH > 0 ? `${d}${units.d} ${remH}${units.h}` : `${d}${units.d}`;
}

export function pluralizePolish(
  count: number,
  one: string,
  few: string,
  many: string
): string {
  const abs = Math.abs(count);
  if (abs === 1) {
    return one;
  }
  const rem10 = abs % 10;
  const rem100 = abs % 100;
  if (rem10 >= 2 && rem10 <= 4 && (rem100 < 12 || rem100 > 14)) {
    return few;
  }
  return many;
}
