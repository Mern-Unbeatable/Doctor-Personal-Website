import { describe, expect, test } from 'vitest';
import { localizeObject } from '../i18n/localize';
import { SEEDS } from '../store/collections';
import { ADMIN_CONFIGS, CLINIC_BN_FIELDS, getAdminConfig } from './admin-config';
import { cleanValue as cleanSchemaValue, shapeTranslation, type Field } from './schema';
import { sanitizeRich } from '../rich-text/sanitize';

/** Cleaned as the server cleans a form (rich text included). */
const cleanValue = (fields: readonly Field[], input: unknown) => cleanSchemaValue(fields, input, '', sanitizeRich);

const TRANSLATED = ['blog', 'case-studies', 'services', 'featured-services', 'expertise', 'fees', 'chambers', 'reviews', 'faq', 'videos'] as const;

type Seed = { id: string; bn?: unknown } & Record<string, unknown>;

/** Every key a Bangla form writes must be a key the English record really has. */
function keysOf(fields: readonly Field[]): string[] {
	return fields.map((field) => field.key);
}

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
				const shaped = shapeTranslation(config.bn!.fields, item.bn, item);
				const { value, errors } = cleanValue(config.bn!.fields, shaped);
				expect(errors, `${name}:${item.id}`).toEqual({});
				const saved = config.bn!.normalize ? config.bn!.normalize(value) : value;
				expect(localizeObject({ ...item, bn: saved }, 'bn'), `${name}:${item.id}`).toEqual(localizeObject(item, 'bn'));
			}
		});

		test(`${name}: every form field is a real field of the record`, () => {
			const config = getAdminConfig(name)!;
			const item = (SEEDS[name] as Seed[])[0]!;
			for (const key of keysOf(config.bn!.fields)) expect(key in item, `${name}.${key}`).toBe(true);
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
