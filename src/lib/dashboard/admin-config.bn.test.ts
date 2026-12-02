import { describe, expect, test } from 'vitest';
import { localizeObject } from '../i18n/localize';
import { SEEDS } from '../store/collections';
import { ADMIN_CONFIGS, CLINIC_BN_FIELDS, getAdminConfig } from './admin-config';
import { cleanValue as cleanSchemaValue, shapeTranslation, splitShared, withSharedValues, type Field } from './schema';
import { sanitizeRich } from '../rich-text/sanitize';

/** Cleaned as the server cleans a form (rich text included). */
const cleanValue = (fields: readonly Field[], input: unknown) => cleanSchemaValue(fields, input, '', sanitizeRich);

const TRANSLATED = ['blog', 'case-studies', 'services', 'expertise', 'fees', 'chambers', 'reviews', 'faq', 'videos'] as const;

type Seed = { id: string; bn?: unknown } & Record<string, unknown>;

/** Every key a Bangla form writes into `bn` must be a key the English record really has (shared fields go to the record). */
function keysOf(fields: readonly Field[]): string[] {
	return fields.filter((field) => !field.shared).map((field) => field.key);
}

/** The visible fields of a form, deep, as "key" or "group/key" paths in the order the form shows them. */
function pathsOf(fields: readonly Field[], prefix = ''): string[] {
	return fields
		.filter((field) => !field.hidden)
		.flatMap((field) => {
			const path = prefix + field.key;
			return 'fields' in field && (field.type === 'group' || field.type === 'repeater') ? [path, ...pathsOf(field.fields, path + '/')] : [path];
		});
}

describe('the Bangla tab does not ask again for what is the same in both languages', () => {
	const ctx = { services: [], sources: [] } as never;

	test('no picture, link, price, yes/no, choice, date or time is repeated: only text and numbers are in the Bangla form', () => {
		for (const name of TRANSLATED) {
			const config = getAdminConfig(name)!;
			const walk = (fields: readonly Field[], where: string) => {
				for (const field of fields) {
					if (field.hidden) continue;
					if ('fields' in field && (field.type === 'group' || field.type === 'repeater')) {
						walk(field.fields, where + '/' + field.key);
						continue;
					}
					const allowed = field.type === 'number' || (field.type === 'text' || field.type === 'textarea' || field.type === 'lines' || field.type === 'paragraphs');
					expect(allowed, `${name} Bangla form: ${where}/${field.key} is a ${field.type}`).toBe(true);
				}
			};
			walk(config.bn!.fields, name);
		}
	});

	test('the Bangla fields are in the same order as the English ones (a number stays in its English place)', () => {
		for (const name of TRANSLATED) {
			const config = getAdminConfig(name)!;
			const english = pathsOf(config.fields(ctx));
			const bangla = pathsOf(config.bn!.fields).filter((path) => english.includes(path));
			const inEnglishOrder = english.filter((path) => bangla.includes(path));
			expect(bangla, name).toEqual(inEnglishOrder);
		}
	});

	test('a number is the only shared field, and it is shown in Bangla digits', () => {
		for (const name of TRANSLATED) {
			const shared = pathsOf(getAdminConfig(name)!.bn!.fields.filter((field) => field.shared));
			for (const path of shared) expect(path, name).toMatch(/rating|count|years|number|order/i);
		}
		const review = getAdminConfig('reviews')!.bn!.fields.find((field) => field.key === 'rating')!;
		expect(review).toMatchObject({ shared: true, digits: 'bn' });
	});
});

describe('Bangla forms exist for the website content and not for private records', () => {
	test('each website collection has a Bangla form', () => {
		for (const name of TRANSLATED) {
			const config = getAdminConfig(name)!;
			expect(config.bn?.fields.length, name).toBeGreaterThan(1);
		}
	});

	test('appointments and patients are never translated', () => {
		expect(getAdminConfig('appointments')!.bn).toBeUndefined();
		expect(getAdminConfig('patients')!.bn).toBeUndefined();
		expect(ADMIN_CONFIGS.filter((c) => c.bn).map((c) => c.name).sort()).toEqual([...TRANSLATED].sort());
	});

	test('no Bangla field is required, so a half-finished translation can always be saved', () => {
		const walk = (fields: readonly Field[]): boolean[] =>
			fields.flatMap((f) => [!!f.required, ...('fields' in f ? walk(f.fields) : [])]);
		for (const config of ADMIN_CONFIGS) if (config.bn) expect(walk(config.bn.fields).some(Boolean), config.name).toBe(false);
		expect(walk(CLINIC_BN_FIELDS).some(Boolean)).toBe(false);
	});
});

describe('the built-in Bangla passes through its own form without losing a word', () => {
	for (const name of TRANSLATED) {
		test(name, () => {
			const config = getAdminConfig(name)!;
			const items = SEEDS[name] as Seed[];
			expect(items.length).toBeGreaterThan(0);
			for (const item of items) {
				// As the Bangla tab shows it: the translation, and the shared fields (a picture, a price) from the record.
				const shaped = withSharedValues(config.bn!.fields, shapeTranslation(config.bn!.fields, item.bn, item), config.toForm(item as never));
				const { value, errors } = cleanValue(config.bn!.fields, shaped);
				expect(errors, `${name}:${item.id}`).toEqual({});
				const { own } = splitShared(config.bn!.fields, value, item.bn);
				// As the server saves it: the earlier Bangla the form does not show is kept.
				const kept = { ...(item.bn as Record<string, unknown> | undefined), ...own };
				const saved = config.bn!.normalize ? config.bn!.normalize(kept) : kept;
				expect(localizeObject({ ...item, bn: saved }, 'bn'), `${name}:${item.id}`).toEqual(localizeObject(item, 'bn'));
			}
		});

		test(`${name}: every form field is a real field of the record`, () => {
			const config = getAdminConfig(name)!;
			const item = (SEEDS[name] as Seed[])[0]!;
			// A key the record may leave out when empty (a fee's short description) is still one of its form fields.
			for (const key of keysOf(config.bn!.fields)) expect(key in item || key in config.toForm(item as never), `${name}.${key}`).toBe(true);
		});
	}
});

describe('what the Bangla form adds on save', () => {
	test('a blog post gets its full Bangla headline from the two parts', () => {
		const normalize = getAdminConfig('blog')!.bn!.normalize!;
		expect(normalize({ titleLead: 'ঘুম:', titleRest: 'ভালো ঘুমের গুরুত্ব' }).title).toBe('ঘুম: ভালো ঘুমের গুরুত্ব');
		expect(normalize({ titleLead: '', titleRest: '' }).title).toBe('');
	});
});

describe('clinic Bangla form', () => {
	test('covers the address, the opening hours and the appointment table', () => {
		expect(keysOf(CLINIC_BN_FIELDS)).toEqual(['location', 'hours', 'schedule']);
	});
});
