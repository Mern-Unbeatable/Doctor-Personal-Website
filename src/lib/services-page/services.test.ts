import { describe, expect, test } from 'vitest';
import { bodyFromForm, changesFromForm, emptyServiceForm, formFromService, validateServiceForm } from './form';
import { hasBanglaBody, paragraphsOf, toServiceCard, toServiceSummary } from './convert';
import { SAMPLE_SERVICE_RECORDS } from './sample';

const record = () => structuredClone(SAMPLE_SERVICE_RECORDS[0]!);
const HAS = { image: true, audienceImage: true, whyImage: true };

describe('a service as the pages show it', () => {
	test('the card has the name, the address and the picture', () => {
		const summary = toServiceSummary(record(), 'en');
		expect(summary).toMatchObject({ slug: 'general-medicine-consultation', href: '/services/general-medicine-consultation', title: 'General Medicine Consultation' });
		expect(summary.image.src).toBe(record().imageUrl);
		expect(toServiceSummary(record(), 'bn').href).toBe('/bn/services/general-medicine-consultation');
	});

	test('the detail page has paragraphs, lists, and the approach split into the first paragraph and the rest', () => {
		const service = record();
		service.consultationApproachFull = { en: 'One.\n\nTwo.\n\nThree.', bn: '' };
		const card = toServiceCard(service, 'en');
		expect(card.paragraphs.length).toBeGreaterThanOrEqual(3);
		expect(card.includes[0]).toContain('Comprehensive health assessments');
		expect(card.approach).toBe('One.');
		expect(card.approachMore).toBe('Two.\n\nThree.');
		expect(card.whyChoose.heading).toBe('Why Choose General Medicine Consultation');
	});

	test('the Bangla page uses the Bangla text and falls back to English where there is none', () => {
		const service = record();
		service.name = { en: 'English name', bn: 'বাংলা নাম' };
		service.includedItems = [{ en: 'One', bn: 'এক' }, { en: 'Two', bn: '' }];
		const card = toServiceCard(service, 'bn');
		expect(card.title).toBe('বাংলা নাম');
		expect(card.includes).toEqual(['এক', 'Two']);
		expect(hasBanglaBody(service)).toBe(true);
		expect(hasBanglaBody(record())).toBe(false);
	});

	test('paragraphs are separated by a blank line', () => {
		expect(paragraphsOf('A\n\nB\r\n\r\n  \r\nC')).toEqual(['A', 'B', 'C']);
	});
});

describe('the service form', () => {
	test('the saved service fills the form, and an unchanged form changes nothing', () => {
		const service = record();
		const form = formFromService(service);
		expect(form.nameEn).toBe('General Medicine Consultation');
		expect(form.includedEn.split('\n')).toHaveLength(service.includedItems.length);
		expect(changesFromForm(service, form)).toEqual({});
	});

	test('a change sends only that part, in both languages', () => {
		const service = record();
		const form = { ...formFromService(service), nameEn: 'New name', nameBn: 'নতুন নাম' };
		expect(changesFromForm(service, form)).toEqual({ name: { en: 'New name', bn: 'নতুন নাম' } });
	});

	test('the Bangla line stays beside its English line', () => {
		const body = bodyFromForm({ ...emptyServiceForm(), includedEn: 'One\nTwo\n\nThree', includedBn: 'এক\nদুই\n\nতিন' });
		expect(body.includedItems).toEqual([{ en: 'One', bn: 'এক' }, { en: 'Two', bn: 'দুই' }, { en: 'Three', bn: 'তিন' }]);
	});

	test('a new service needs its texts and all three pictures', () => {
		const errors = validateServiceForm(emptyServiceForm(), { creating: true, has: { ...HAS, whyImage: false } });
		expect(Object.keys(errors).sort()).toEqual(['approachEn', 'includedEn', 'introEn', 'nameEn', 'pictures', 'whyHeadingEn']);
		expect(validateServiceForm(formFromService(record()), { creating: false, has: { image: false, audienceImage: false, whyImage: false } })).toEqual({});
	});

	test('more Bangla lines than English lines are refused', () => {
		const form = { ...formFromService(record()), audienceBn: 'এক\nদুই\nতিন\nচার\nপাঁচ\nছয়\nসাত\nআট\nনয়\nদশ\nএগারো\nবারো' };
		expect(validateServiceForm(form, { creating: false, has: HAS })).toHaveProperty('audienceBn');
	});
});
