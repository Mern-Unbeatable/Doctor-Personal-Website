import type { Locale } from '../i18n/locale';

/** Locale used for numbers: Bangla digits on Bangla pages. */
const NUMBER_LOCALE: Record<Locale, string> = { en: 'en-US', bn: 'bn-BD' };

export const formatNumber = (value: number, locale: Locale): string => new Intl.NumberFormat(NUMBER_LOCALE[locale]).format(value);

/** Replaces {name} markers in a text. A marker with no value stays as it is. */
export function fillTemplate(template: string, values: Record<string, string | number>): string {
	return template.replace(/\{(\w+)\}/g, (marker, name: string) => (name in values ? String(values[name]) : marker));
}
