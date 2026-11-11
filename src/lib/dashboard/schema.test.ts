import { describe, expect, test } from 'vitest';
import { cleanValue, emptyValue, shapeTranslation, slugify, uniqueSlug, type Field } from './schema';

const fields: Field[] = [
	{ key: 'title', label: 'Title', type: 'text', required: true, maxLength: 20 },
	{ key: 'count', label: 'Count', type: 'number', min: 1, max: 9 },
	{ key: 'kind', label: 'Kind', type: 'select', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] },
	{ key: 'on', label: 'On', type: 'boolean' },
	{ key: 'tags', label: 'Tags', type: 'lines' },
	{ key: 'paras', label: 'Paragraphs', type: 'paragraphs' },
	{ key: 'email', label: 'Email', type: 'email' },
	{
		key: 'image',
		label: 'Image',
		type: 'image',
	},
	{
		key: 'box',
		label: 'Box',
		type: 'group',
		fields: [{ key: 'heading', label: 'Heading', type: 'text', required: true }],
	},
	{
		key: 'rows',
		label: 'Rows',
		type: 'repeater',
		itemLabel: 'Row',
		fields: [{ key: 'name', label: 'Name', type: 'text', required: true }],
	},
];

const valid = {
	title: '  Hello  ',
	count: '3',
	kind: 'a',
	on: true,
	tags: 'one\n\n two \n',
	paras: 'First paragraph.\n\nSecond one.',
	email: 'a@b.co',
	image: { src: '/assets/x.webp', alt: 'x', width: '10', height: 20 },
	box: { heading: 'H' },
	rows: [{ name: 'r1' }],
};

describe('slugify and uniqueSlug', () => {
	test('lowercases, strips punctuation and joins with dashes', () => {
		expect(slugify('Living Well: Diet, Activity & Medicines!')).toBe('living-well-diet-activity-and-medicines');
		expect(slugify('  --Hello   World-- ')).toBe('hello-world');
		expect(slugify('???')).toBe('item');
	});

	test('uniqueSlug adds a counter when the slug is taken', () => {
		expect(uniqueSlug('hello', ['hello', 'hello-2'])).toBe('hello-3');
		expect(uniqueSlug('hello', [])).toBe('hello');
	});
});

describe('cleanValue', () => {
	test('trims text, coerces numbers, splits lists and paragraphs', () => {
		const { value, errors } = cleanValue(fields, valid);
		expect(errors).toEqual({});
		expect(value).toEqual({
			title: 'Hello',
			count: 3,
			kind: 'a',
			on: true,
			tags: ['one', 'two'],
			paras: ['First paragraph.', 'Second one.'],
			email: 'a@b.co',
			image: { src: '/assets/x.webp', alt: 'x', width: 10, height: 20 },
			box: { heading: 'H' },
			rows: [{ name: 'r1' }],
		});
	});

	test('reports required fields, bad numbers, bad selects, bad emails and long text by path', () => {
		const { errors } = cleanValue(fields, {
			title: '   ',
			count: '99',
			kind: 'z',
			email: 'nope',
			box: { heading: '' },
			rows: [{ name: '' }],
		});
		expect(errors.title).toMatch(/required/i);
		expect(errors.count).toMatch(/between 1 and 9/);
		expect(errors.kind).toBeDefined();
		expect(errors.email).toMatch(/valid email/i);
		expect(errors['box.heading']).toMatch(/required/i);
		expect(errors['rows.0.name']).toMatch(/required/i);
		expect(cleanValue(fields, { ...valid, title: 'x'.repeat(21) }).errors.title).toMatch(/at most 20/);
	});

	test('drops fields the schema does not know about', () => {
		const { value } = cleanValue(fields, { ...valid, __proto__x: 'evil', extra: 1 });
		expect(Object.keys(value)).not.toContain('extra');
	});

	test('image paths must stay inside /assets or be http(s) links', () => {
		const bad = cleanValue(fields, { ...valid, image: { src: 'javascript:alert(1)', alt: 'x', width: 1, height: 1 } });
		expect(bad.errors['image.src']).toBeDefined();
		const outside = cleanValue(fields, { ...valid, image: { src: '/etc/passwd', alt: 'x', width: 1, height: 1 } });
		expect(outside.errors['image.src']).toBeDefined();
	});

	test('an empty image is allowed unless the field is required', () => {
		const optional = cleanValue([{ key: 'image', label: 'Image', type: 'image' }], { image: { src: '', alt: '', width: 0, height: 0 } });
		expect(optional.errors).toEqual({});
		const required = cleanValue([{ key: 'image', label: 'Image', type: 'image', required: true }], { image: { src: '', alt: '', width: 0, height: 0 } });
		expect(required.errors.image).toMatch(/required/i);
	});
});

describe('emptyValue', () => {
	test('builds a blank record that matches the schema shape', () => {
		const blank = emptyValue(fields);
		expect(blank.title).toBe('');
		expect(blank.tags).toEqual([]);
		expect(blank.on).toBe(false);
		expect(blank.box).toEqual({ heading: '' });
		expect(blank.rows).toEqual([]);
		expect(blank.image).toEqual({ src: '', alt: '', width: 0, height: 0 });
	});
});

describe('shapeTranslation (the Bangla form)', () => {
	const bnFields: Field[] = [
		{ key: 'title', label: 'Title', type: 'text' },
		{ key: 'items', label: 'Items', type: 'lines' },
		{ key: 'image', label: 'Image', type: 'group', fields: [{ key: 'alt', label: 'Description', type: 'text' }] },
		{ key: 'sections', label: 'Sections', type: 'repeater', itemLabel: 'Section', fixed: true, fields: [{ key: 'heading', label: 'Heading', type: 'text' }] },
	];
	const english = { title: 'T', items: ['a', 'b'], image: { alt: 'x' }, sections: [{ heading: 'h1' }, { heading: 'h2' }, { heading: 'h3' }] };

	test('uses the saved Bangla where there is some, and leaves the rest empty', () => {
		const shaped = shapeTranslation(bnFields, { title: 'শিরোনাম', sections: [{ heading: 'এক' }] }, english);
		expect(shaped).toEqual({ title: 'শিরোনাম', items: [], image: { alt: '' }, sections: [{ heading: 'এক' }, { heading: '' }, { heading: '' }] });
	});

	test('has one row per English item, however little Bangla was saved', () => {
		expect((shapeTranslation(bnFields, undefined, english).sections as unknown[]).length).toBe(3);
		expect((shapeTranslation(bnFields, { sections: [{}, {}, {}, { heading: 'extra' }] }, english).sections as unknown[]).length).toBe(3);
	});

	test('survives missing or odd input', () => {
		expect(() => shapeTranslation(bnFields, 'nope', null)).not.toThrow();
		expect(shapeTranslation(bnFields, null, {}).title).toBe('');
	});

	test('a Bangla form can be saved half empty: nothing is required', () => {
		const { errors } = cleanValue(bnFields, shapeTranslation(bnFields, undefined, english));
		expect(errors).toEqual({});
	});
});
