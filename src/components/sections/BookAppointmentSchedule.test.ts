import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { BOOK_APPOINTMENT_SCHEDULE } from '../../lib/book-appointment/content';
import { toChamber } from '../../lib/chambers/backend';
import { ONLINE_CONSULTATION_FEE } from '../../lib/chambers/content';
import { SAMPLE_CHAMBERS, stubBackendChambers } from '../../lib/chambers/test-support';

/** The chambers come from the backend: the tests get these two. */
const CHAMBERS = SAMPLE_CHAMBERS.map((record) => toChamber(record, 'en'));
import BookAppointmentPage from './BookAppointmentPage.astro';

let html = '';

beforeAll(async () => {
	stubBackendChambers();
	const container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
	html = await container.renderToString(BookAppointmentPage);
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

describe('Schedule panel (Figma)', () => {
	test('content has the "Timing for Appointments" heading', () => {
		expect(BOOK_APPOINTMENT_SCHEDULE.heading).toBe('Timing for Appointments');
	});

	test('the panel is labelled by a centred, mint, semibold heading', () => {
		const heading = openingTag(html, 'data-schedule-heading');
		expect(heading).toContain('text-center');
		expect(heading).toContain('text-surface');
		expect(heading).toContain('font-semibold');
		expect(html).toContain(BOOK_APPOINTMENT_SCHEDULE.heading);
		const id = heading.match(/id="([^"]+)"/)![1];
		expect(openingTag(html, 'data-schedule-panel')).toContain(`aria-labelledby="${id}"`);
	});

	test('the panel has the roomier Figma padding', () => {
		expect(openingTag(html, 'data-schedule-panel')).toContain('laptop:p-10');
	});
});

describe('Timing for Appointments: a carousel of the places the doctor sees patients', () => {
	test('has a track with a previous and a next arrow that switch off at the ends', () => {
		const carousel = openingTag(html, 'data-chamber-carousel');
		expect(carousel).toContain('data-carousel');
		expect(carousel).toContain('data-carousel-edges');
		expect(html).toContain('data-carousel-track');
		expect(html).toContain('data-carousel-prev');
		expect(html).toContain('data-carousel-next');
	});

	test('has a card for every chamber and for the online consultation, with address, days, hours and fee', () => {
		for (const chamber of CHAMBERS) {
			expect(html).toContain(`data-chamber-card="${chamber.id}"`);
			expect(html).toContain(chamber.name);
			expect(html).toContain(chamber.address);
			expect(html).toContain(chamber.offlineFee);
		}
		expect(html).toContain('data-chamber-card="online"');
		expect(html).toContain(ONLINE_CONSULTATION_FEE);
		expect(html).toMatch(/Mon to Fri/);
	});

	test('each card has a "Book here" link that picks that place in the form below', () => {
		for (const chamber of CHAMBERS) expect(html).toMatch(new RegExp(`<a[^>]*href="/book-appointment\\?chamber=${chamber.id}#contact-info"[^>]*data-chamber-choice|<a[^>]*data-chamber-choice[^>]*href="/book-appointment\\?chamber=${chamber.id}#contact-info"`));
		expect(html).toMatch(/href="\/book-appointment\?type=online#contact-info"/);
	});

	test('on the dark panel the cards are light', () => {
		for (const card of html.match(/<li[^>]*data-chamber-card[^>]*>/g) ?? []) expect(card).toContain('bg-surface');
	});

	test('the old table is gone', () => {
		expect(html).not.toContain('data-schedule-row');
		expect(html).not.toContain('<table');
	});
});
