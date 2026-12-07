import { describe, expect, test } from 'vitest';
import { hasBanglaBody, toExpertiseCard, toExpertiseSummary } from './convert';
import { changesFromForm, emptyExpertiseForm, emptyImage, formFromExpertise, sectionsChanged, sectionsOf, textOf, validateExpertiseForm } from './form';
import { SAMPLE_EXPERTISE_RECORDS } from './sample';

const record = () => structuredClone(SAMPLE_EXPERTISE_RECORDS[0]!);

describe('an area of expertise as the pages show it', () => {
	test('the card has the title, the address and the picture', () => {
		const summary = toExpertiseSummary(record(), 'en');
		expect(summary).toMatchObject({ slug: 'hypertension-management', href: '/areas-of-expertise/hypertension-management' });
		expect(summary.image.src).toBe(record().imageUrl);
		expect(toExpertiseSummary(record(), 'bn').href.startsWith('/bn/areas-of-expertise/')).toBe(true);
	});

	test('the text sections come first, then the image sections with their pictures on alternate sides, then the closing note', () => {
		const card = toExpertiseCard(record(), 'en');
		expect(card.sections.length).toBeGreaterThanOrEqual(2);
		expect(card.splits).toHaveLength(2);
		expect(card.splits.map((split) => split.imageSide)).toEqual(['right', 'left']);
		expect(card.splits[0]!.items.length).toBeGreaterThan(0);
		expect(card.splits[0]!.closing).toBe('');
		expect(card.note?.heading).toBeTruthy();
		const without = toExpertiseCard({ ...record(), closingHeading: null, closingText: null }, 'en');
		expect(without.note).toBeUndefined();
	});

	test('the Bangla page uses the Bangla text and falls back to English', () => {
		const area = record();
		area.title = { en: 'English', bn: 'বাংলা' };
		expect(toExpertiseCard(area, 'bn').title).toBe('বাংলা');
		expect(toExpertiseCard(area, 'bn').sections[0]!.heading).toBeTruthy();
		expect(hasBanglaBody(area)).toBe(false);
		area.introduction = { en: 'Intro', bn: 'ভূমিকা' };
		expect(hasBanglaBody(area)).toBe(true);
	});
});

describe('the expertise form', () => {
	test('the saved area fills the form, and an unchanged form changes nothing', () => {
		const area = record();
		const form = formFromExpertise(area);
		expect(form.images[0]!.url).toBe(area.sections.find((section) => section.kind === 'IMAGE_LIST' && 'imageUrl' in section)!.imageUrl);
		expect(changesFromForm(area, form)).toEqual({});
		expect(sectionsChanged(area, form)).toBe(false);
	});

	test('a text change sends only the text; a section change is a section change', () => {
		const area = record();
		const form = formFromExpertise(area);
		form.introEn = 'A new introduction.';
		expect(changesFromForm(area, form)).toEqual({ introduction: { en: 'A new introduction.', bn: area.introduction.bn } });
		expect(sectionsChanged(area, form)).toBe(false);
		form.texts[0]!.headingEn = 'Changed';
		expect(sectionsChanged(area, form)).toBe(true);
	});

	test('the sections go to the backend as one list: the text sections, then the image sections', () => {
		const form = { ...emptyExpertiseForm(), titleEn: 'Heart care' };
		form.texts = [{ headingEn: 'A', headingBn: '', bodyEn: 'a', bodyBn: '' }];
		form.images = [{ ...emptyImage(), headingEn: 'B', itemsEn: 'One\nTwo', itemsBn: 'এক' }];
		expect(sectionsOf(form).map((section) => section.kind)).toEqual(['TEXT', 'IMAGE_LIST']);
		expect(sectionsOf(form)[1]).toMatchObject({ items: [{ en: 'One', bn: 'এক' }, { en: 'Two', bn: '' }] });
		expect(textOf(form)).not.toHaveProperty('closingHeading');
		expect(textOf({ ...form, closingHeadingEn: 'Note', closingTextEn: 'Text' })).toMatchObject({ closingHeading: { en: 'Note', bn: '' }, closingText: { en: 'Text', bn: '' } });
	});

	test('a new area needs its texts and pictures; an image section needs its picture; the closing note is both or neither', () => {
		expect(Object.keys(validateExpertiseForm(emptyExpertiseForm(), { creating: true, hasImage: false })).sort()).toEqual(['image', 'introEn', 'text.0', 'titleEn']);
		const form = formFromExpertise(record());
		form.images[0]!.url = null;
		expect(validateExpertiseForm(form, { creating: false, hasImage: false })).toHaveProperty(['image.0']);
		const note = formFromExpertise(record());
		note.closingTextEn = '';
		expect(validateExpertiseForm(note, { creating: false, hasImage: false })).toHaveProperty('closing');
	});
});
