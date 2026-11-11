import { localePath, type Locale } from './locale';

/**
 * Translations are stored as a partial copy of the English content: only the text that differs.
 * Everything not translated (images, numbers, links, ids, and any text still missing) stays English,
 * so a half-translated page is never broken.
 */

/** What a translation may contain: same shape as the English content, every text a plain string, everything optional. */
export type Loose<T> = T extends string
	? string
	: T extends number | boolean
		? T
		: T extends (...args: never[]) => unknown
			? T
			: T extends readonly (infer U)[]
				? readonly Loose<U>[]
				: T extends object
					? { [K in keyof T]?: Loose<T[K]> }
					: T;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

/** Returns `base` with the translated text from `over` laid on top. Never changes either argument. */
export function mergeLocalized<T>(base: T, over: unknown): T {
	if (typeof base === 'string') return (typeof over === 'string' && over.trim() !== '' ? over : base) as T;
	if (Array.isArray(base)) {
		const list = Array.isArray(over) ? over : [];
		return base.map((item, index) => mergeLocalized(item, list[index])) as T;
	}
	if (isPlainObject(base)) {
		const source = isPlainObject(over) ? over : {};
		const out: Record<string, unknown> = {};
		for (const key of Object.keys(base)) out[key] = mergeLocalized(base[key], source[key]);
		return out as T;
	}
	return base;
}

/** Points every internal `href` at the right language. Other values are copied untouched. */
function localizeLinks<T>(value: T, locale: Locale): T {
	if (Array.isArray(value)) return value.map((item) => localizeLinks(item, locale)) as T;
	if (isPlainObject(value)) {
		const out: Record<string, unknown> = {};
		for (const key of Object.keys(value)) {
			const item = value[key];
			out[key] = key === 'href' && typeof item === 'string' ? localePath(item, locale) : localizeLinks(item, locale);
		}
		return out as T;
	}
	return value;
}

/**
 * The content of one module (for example `import * as base from '.../hero/content'`) in `locale`.
 * English returns the module itself, so nothing about the English site changes.
 */
export function localize<T extends object>(locale: Locale, base: T, overrides?: Loose<NoInfer<T>>): T {
	if (locale === 'en') return base;
	return localizeLinks(mergeLocalized(base, overrides), locale);
}

type WithId = { id: string };

/**
 * One saved item (a blog post, FAQ, the clinic settings, ...) in `locale`. The Bangla lives in the item's own
 * `bn` field, written in the dashboard. English drops that field; Bangla lays it over the English text.
 * An item without any Bangla is returned as it is.
 */
export function localizeObject<T extends object>(item: T, locale: Locale): T {
	if (locale === 'en') {
		if (!('bn' in item)) return item;
		const { bn: _bn, ...rest } = item as T & { bn?: unknown };
		return rest as unknown as T;
	}
	const { bn, ...rest } = item as T & { bn?: unknown };
	return localizeLinks(mergeLocalized(rest as unknown as T, bn), locale);
}

/** A list of saved items in `locale`. The same list comes back when nothing needed to change. */
export function localizeRecords<T extends WithId>(items: readonly T[], locale: Locale): readonly T[] {
	const localized = items.map((item) => localizeObject(item, locale));
	return localized.every((item, index) => item === items[index]) ? items : localized;
}
