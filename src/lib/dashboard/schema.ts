import { isRichEmpty, isRichHtml, textToHtml, type RichVariant } from '../rich-text/text';

/** The paragraphs of a value that holds several, a blank line apart (how the editor writes them). */
const splitPieces = (value: unknown): string[] =>
	typeof value === 'string' ? value.split(/\r?\n\s*\r?\n/).map((piece) => piece.trim()).filter(Boolean) : [];

/** The paragraphs after the first, as one value: a lone piece stays as it is (plain text stays plain), several become HTML. */
const joinRest = (pieces: readonly string[]): string =>
	pieces.length <= 1 ? (pieces[0] ?? '') : pieces.map((piece) => (isRichHtml(piece) ? piece : textToHtml(piece))).join('');

/**
 * The values a form shows: a field that holds two saved fields (`alsoHolds`) shows both in its one editor, a blank line
 * apart. Used for the record and for the English beside a translation.
 */
export function mergeHeld(fields: readonly Field[], input: unknown): Values {
	const source = (typeof input === 'object' && input !== null && !Array.isArray(input) ? input : {}) as Values;
	const out: Values = { ...source };
	for (const field of fields) {
		const value = source[field.key];
		if (field.type === 'textarea' && field.alsoHolds) {
			out[field.key] = [value, source[field.alsoHolds]].filter((piece) => typeof piece === 'string' && piece.trim() !== '').join(field.rich ? '\n\n' : '\n');
			// The second field now lives inside the first, so it is not sent (or counted) twice.
			delete out[field.alsoHolds];
		} else if (field.type === 'group') {
			out[field.key] = mergeHeld(field.fields, value);
		} else if (field.type === 'repeater' && Array.isArray(value)) {
			out[field.key] = value.map((item) => mergeHeld(field.fields, item));
		}
	}
	return out;
}

/**
 * One schema describes an editable record. The dashboard renders its form from it,
 * and the server uses the same schema to validate and clean whatever is submitted.
 */

type Base = {
	key: string;
	label: string;
	hint?: string;
	required?: boolean;
	/** Kept and saved as it is, but not shown in the form (the picture descriptions). */
	hidden?: boolean;
	/** Shown but cannot be changed (a choice that was made for the person); its value is still saved. */
	locked?: boolean;
	/** In a Bangla form: the same value in both languages (a rating), saved on the record itself and shown in both tabs. */
	shared?: boolean;
	/** A number shown and typed in Bangla digits (৫) in the Bangla tab. */
	digits?: 'bn';
};

export type TextField = Base & {
	type: 'text' | 'textarea' | 'email' | 'date' | 'time';
	placeholder?: string;
	maxLength?: number;
	rows?: number;
	/** A long text written with the rich text editor ('full' for an article, 'mini' for a paragraph), saved as clean HTML. */
	rich?: RichVariant;
	/**
	 * One box for two saved fields, so the page that shows them apart stays exactly as it is. In a rich text field the first
	 * paragraph is saved in this field and the rest in the field named here; in a plain text box, the first line and the rest.
	 */
	alsoHolds?: string;
};

export type Field =
	| TextField
	| (Base & { type: 'number'; min?: number; max?: number; step?: number })
	| (Base & {
			type: 'select';
			options: readonly { value: string; label: string }[];
			/** 'icon': chosen from a grid of the icons themselves (the Why choose me cards) instead of a list of names. */
			picker?: 'icon';
	  })
	| (Base & { type: 'boolean' })
	/** An array of short strings, one per line. */
	| (Base & { type: 'lines'; placeholder?: string })
	/** An array of paragraphs, separated by a blank line. */
	| (Base & { type: 'paragraphs'; placeholder?: string; rich?: RichVariant })
	| (Base & { type: 'image' })
	| (Base & { type: 'group'; fields: readonly Field[] })
	| (Base & {
			type: 'repeater';
			fields: readonly Field[];
			itemLabel: string;
			min?: number;
			/** The rows cannot be added, removed or moved (a translation follows the English rows one to one). */
			fixed?: boolean;
			/** 'cards': on a wide screen the rows sit two side by side, and a picker with the text box after it share one line. */
			layout?: 'cards';
	  });

export type Errors = Record<string, string>;
export type Values = Record<string, unknown>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_MAX = 600;
const LONG_MAX = 8000;
/** Editor HTML is longer than the words it holds (tags, links, pictures). */
const RICH_MAX = { mini: 20_000, full: 60_000 } as const;

export function slugify(text: string): string {
	const slug = text
		.toLowerCase()
		.replace(/&/g, ' and ')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
	return slug || 'item';
}

export function uniqueSlug(base: string, taken: readonly string[]): string {
	if (!taken.includes(base)) return base;
	let n = 2;
	while (taken.includes(`${base}-${n}`)) n += 1;
	return `${base}-${n}`;
}

function isSafeImageSrc(src: string): boolean {
	return /^\/assets\/[\w./-]+$/.test(src) && !src.includes('..') || /^https?:\/\/[^\s]+$/.test(src);
}

function asString(input: unknown): string {
	return typeof input === 'string' ? input : input === undefined || input === null ? '' : String(input);
}

export function emptyValue(fields: readonly Field[]): Values {
	const out: Values = {};
	for (const field of fields) {
		switch (field.type) {
			case 'boolean':
				out[field.key] = false;
				break;
			case 'number':
				out[field.key] = field.min ?? 0;
				break;
			case 'lines':
			case 'paragraphs':
			case 'repeater':
				out[field.key] = [];
				break;
			case 'image':
				out[field.key] = { src: '', alt: '', width: 0, height: 0 };
				break;
			case 'group':
				out[field.key] = emptyValue(field.fields);
				break;
			case 'select':
				out[field.key] = field.options[0]?.value ?? '';
				break;
			default:
				out[field.key] = '';
		}
	}
	return out;
}

function splitList(input: unknown, separator: RegExp): string[] {
	const raw = Array.isArray(input) ? input.map(asString) : asString(input).split(separator);
	return raw.map((line) => line.trim()).filter(Boolean);
}

/** Cleans the HTML of a rich text field (lib/rich-text/sanitize.ts on the server). */
export type RichSanitizer = (html: string, variant: RichVariant) => string;

/**
 * Validates `input` against `fields`. Returns the cleaned value and errors keyed by dotted path.
 * A form with rich text fields needs `sanitize`: without it nothing is saved (an error is thrown), so HTML can never be
 * stored uncleaned. It is passed in (not imported) so this file stays free of the HTML parser.
 */
export function cleanValue(
	fields: readonly Field[],
	input: unknown,
	path = '',
	sanitize?: RichSanitizer,
): { value: Values; errors: Errors } {
	const clean: RichSanitizer = (html, variant) => {
		if (!sanitize) throw new Error('cleanValue: a rich text field needs a sanitizer.');
		return sanitize(html, variant);
	};
	const source = (typeof input === 'object' && input !== null ? input : {}) as Values;
	const value: Values = {};
	const errors: Errors = {};
	const at = (key: string) => (path ? `${path}.${key}` : key);

	for (const field of fields) {
		const raw = source[field.key];
		const key = at(field.key);
		const required = (message = `${field.label} is required.`) => {
			errors[key] = message;
		};

		switch (field.type) {
			case 'text':
			case 'textarea':
			case 'email':
			case 'date':
			case 'time': {
				const rich = field.type === 'textarea' ? field.rich : undefined;
				const held = field.type === 'textarea' ? field.alsoHolds : undefined;
				let text: string;
				if (held && !rich) {
					// One box, two saved lines (a headline in two parts, a sentence over two lines): line 1 here, the rest in `held`.
					const lines = [...asString(raw).split(/\r?\n/), asString(source[held])].map((line) => line.trim()).filter(Boolean);
					text = lines[0] ?? '';
					value[held] = lines.slice(1).join(' ');
				} else if (rich && held) {
					// One editor, two saved fields: the first paragraph here, the rest in `held`. A record sent the old way
					// (both fields apart) is read the same way.
					const pieces = [...splitPieces(raw), ...splitPieces(source[held])].map((piece) => clean(piece, rich)).filter((piece) => !isRichEmpty(piece));
					text = pieces[0] ?? '';
					value[held] = joinRest(pieces.slice(1));
				} else {
					text = rich ? clean(asString(raw), rich) : asString(raw).trim();
				}
				const max = field.maxLength ?? (rich ? RICH_MAX[rich] : field.type === 'textarea' ? LONG_MAX : DEFAULT_MAX);
				if ((rich ? isRichEmpty(text) : !text) && field.required) required();
				else if (text.length > max) errors[key] = `${field.label} must be at most ${max} characters.`;
				else if (field.type === 'email' && text && !EMAIL_PATTERN.test(text)) errors[key] = 'Please enter a valid email address.';
				else if (field.type === 'date' && text && !/^\d{4}-\d{2}-\d{2}$/.test(text)) errors[key] = 'Please choose a valid date.';
				else if (field.type === 'time' && text && !/^\d{2}:\d{2}$/.test(text)) errors[key] = 'Please choose a valid time.';
				value[field.key] = text;
				break;
			}
			case 'number': {
				const text = toLatinDigits(asString(raw)).trim();
				const number = Number(text);
				if (!text) {
					if (field.required) required();
					value[field.key] = field.min ?? 0;
				} else if (!Number.isFinite(number)) {
					errors[key] = `${field.label} must be a number.`;
					value[field.key] = field.min ?? 0;
				} else {
					if ((field.min !== undefined && number < field.min) || (field.max !== undefined && number > field.max)) {
						errors[key] = `${field.label} must be between ${field.min ?? '-'} and ${field.max ?? '-'}.`;
					}
					// A field that counts in whole steps (a 1 to 5 rating) takes no decimals.
					else if (field.step === 1 && !Number.isInteger(number)) errors[key] = `${field.label} must be a whole number.`;
					value[field.key] = number;
				}
				break;
			}
			case 'select': {
				const text = asString(raw);
				if (!field.options.some((option) => option.value === text)) errors[key] = `Please choose a valid ${field.label.toLowerCase()}.`;
				value[field.key] = text;
				break;
			}
			case 'boolean':
				value[field.key] = raw === true || raw === 'true' || raw === 'on';
				break;
			case 'lines':
			case 'paragraphs': {
				const rich = field.type === 'paragraphs' ? field.rich : undefined;
				const split = splitList(raw, field.type === 'lines' ? /\r?\n/ : /\r?\n\s*\r?\n/);
				// With the editor each paragraph (or list) is its own piece of clean HTML; an empty one such as <p></p> is dropped.
				const list = rich ? split.map((item) => clean(item, rich)).filter((item) => !isRichEmpty(item)) : split;
				if (field.required && list.length === 0) required();
				if (list.some((item) => item.length > (rich ? RICH_MAX[rich] : LONG_MAX))) errors[key] = `${field.label} has an entry that is too long.`;
				value[field.key] = list;
				break;
			}
			case 'image': {
				const image = (typeof raw === 'object' && raw !== null ? raw : {}) as Values;
				const src = asString(image.src).trim();
				const cleaned = {
					src,
					alt: asString(image.alt).trim().slice(0, DEFAULT_MAX),
					// A pasted link has no known size; use a sensible default so layouts keep their ratio.
					width: Math.max(0, Math.round(Number(image.width) || 0)) || (src ? 1200 : 0),
					height: Math.max(0, Math.round(Number(image.height) || 0)) || (src ? 800 : 0),
				};
				if (!src) {
					if (field.required) required(`${field.label} is required.`);
				} else if (!isSafeImageSrc(src)) {
					errors[`${key}.src`] = 'Use an uploaded image or a full https:// link.';
				}
				value[field.key] = cleaned;
				break;
			}
			case 'group': {
				const nested = cleanValue(field.fields, raw, key, sanitize);
				Object.assign(errors, nested.errors);
				value[field.key] = nested.value;
				break;
			}
			case 'repeater': {
				const list = Array.isArray(raw) ? raw : [];
				const items: Values[] = [];
				list.forEach((item, index) => {
					const nested = cleanValue(field.fields, item, `${key}.${index}`, sanitize);
					Object.assign(errors, nested.errors);
					items.push(nested.value);
				});
				if (field.required && items.length === 0) required(`Add at least one ${field.itemLabel.toLowerCase()}.`);
				if (field.min !== undefined && items.length < field.min) errors[key] = `Add at least ${field.min} ${field.itemLabel.toLowerCase()}.`;
				value[field.key] = items;
				break;
			}
		}
	}
	return { value, errors };
}

const BANGLA_DIGITS = '০১২৩৪৫৬৭৮৯';
/** "5" as "৫": a number shown in the Bangla tab. */
export const toBanglaDigits = (text: string): string => text.replace(/[0-9]/g, (digit) => BANGLA_DIGITS[Number(digit)]!);
/** "৫" as "5": a number typed in Bangla digits is read like any other. */
export const toLatinDigits = (text: string): string => text.replace(/[০-৯]/g, (digit) => String(BANGLA_DIGITS.indexOf(digit)));

const arrayOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const objectOf = (value: unknown): Values => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Values) : {});

/**
 * A Bangla save holds the translation and, for the fields that are the same in both languages (a picture, a price,
 * a rating), the record's own values. This separates them: `own` is the Bangla to keep (a shared field keeps its
 * earlier saved Bangla, such as a picture description), `shared` the values for the record itself (none: undefined).
 */
export function splitShared(fields: readonly Field[], value: Values, saved: unknown, sent?: unknown): { own: Values; shared: Values | undefined } {
	const before = objectOf(saved);
	// Only what was really sent changes the record (a save that holds only the text leaves the picture alone).
	const given = sent === undefined ? value : objectOf(sent);
	const own: Values = { ...value };
	const shared: Values = {};
	let any = false;
	for (const field of fields) {
		if (!(field.key in value)) continue;
		const current = value[field.key];
		if (field.shared) {
			if (field.key in given) {
				shared[field.key] = current;
				any = true;
			}
			if (field.key in before) own[field.key] = before[field.key];
			else delete own[field.key];
		} else if (field.type === 'group') {
			const inner = splitShared(field.fields, objectOf(current), before[field.key], sent === undefined ? undefined : given[field.key] ?? {});
			own[field.key] = inner.own;
			if (inner.shared) {
				shared[field.key] = inner.shared;
				any = true;
			}
		} else if (field.type === 'repeater' && Array.isArray(current)) {
			const rows = current.map((row, index) => splitShared(field.fields, objectOf(row), arrayOf(before[field.key])[index], sent === undefined ? undefined : arrayOf(given[field.key])[index] ?? {}));
			own[field.key] = rows.map((row) => row.own);
			if (rows.some((row) => row.shared)) {
				shared[field.key] = rows.map((row) => row.shared ?? {});
				any = true;
			}
		}
	}
	return { own, shared: any ? shared : undefined };
}

/** The record's form values with the shared values of a Bangla save laid over them (rows by position). */
export function mergeShared(fields: readonly Field[], form: Values, shared: Values): Values {
	const out: Values = { ...form };
	for (const field of fields) {
		if (!(field.key in shared)) continue;
		if (field.shared) out[field.key] = shared[field.key];
		else if (field.type === 'group') out[field.key] = mergeShared(field.fields, objectOf(form[field.key]), objectOf(shared[field.key]));
		else if (field.type === 'repeater') {
			const rows = arrayOf(shared[field.key]);
			out[field.key] = arrayOf(form[field.key]).map((row, index) => mergeShared(field.fields, objectOf(row), objectOf(rows[index])));
		}
	}
	return out;
}

/** A Bangla form's values with each shared field showing the record's own value (rows by position). */
export function withSharedValues(fields: readonly Field[], values: Values, form: Values): Values {
	const out: Values = { ...values };
	for (const field of fields) {
		if (field.shared) out[field.key] = form[field.key];
		else if (field.type === 'group') out[field.key] = withSharedValues(field.fields, objectOf(values[field.key]), objectOf(form[field.key]));
		else if (field.type === 'repeater') {
			const rows = arrayOf(form[field.key]);
			out[field.key] = arrayOf(values[field.key]).map((row, index) => withSharedValues(field.fields, objectOf(row), objectOf(rows[index])));
		}
	}
	return out;
}


/**
 * The values to show in a translation form: what is already saved in `saved`, and empty everywhere else.
 * A repeating section always has one row per row of the English text (`reference`), so rows line up.
 */
/**
 * The Bangla form of a NEW record: its lists (sections, cards) can be added to, removed from and reordered like the
 * English ones, and the two tabs keep their rows together. (A saved record's Bangla tab follows the English rows.)
 */
export function withEditableRows(fields: readonly Field[]): Field[] {
	return fields.map((field) => (field.type === 'repeater' && field.fixed ? { ...field, fixed: false } : field));
}

export function shapeTranslation(fields: readonly Field[], saved: unknown, reference: unknown): Values {
	const bn = objectOf(saved);
	const en = objectOf(reference);
	const out: Values = {};
	for (const field of fields) {
		const value = bn[field.key];
		switch (field.type) {
			case 'lines':
			case 'paragraphs':
				out[field.key] = arrayOf(value).filter((item) => typeof item === 'string');
				break;
			case 'group':
				out[field.key] = shapeTranslation(field.fields, value, en[field.key]);
				break;
			case 'repeater': {
				const savedRows = arrayOf(value);
				const rows = field.fixed ? arrayOf(en[field.key]).length : savedRows.length;
				out[field.key] = Array.from({ length: rows }, (_, index) => shapeTranslation(field.fields, savedRows[index], arrayOf(en[field.key])[index]));
				break;
			}
			default:
				out[field.key] = typeof value === 'string' ? value : '';
				// The second saved field of a combined editor comes along, so the form can show both.
				if (field.type === 'textarea' && field.alsoHolds) out[field.alsoHolds] = typeof bn[field.alsoHolds] === 'string' ? bn[field.alsoHolds] : '';
		}
	}
	return out;
}
