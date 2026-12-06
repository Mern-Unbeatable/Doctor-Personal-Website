import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { toChamber } from '../../lib/chambers/backend';
import { ONLINE_CONSULTATION_FEE } from '../../lib/chambers/content';
import { SAMPLE_CHAMBERS, stubBackendChambers } from '../../lib/chambers/test-support';

/** The chambers come from the backend: the tests get these two. */
const CHAMBERS = SAMPLE_CHAMBERS.map((record) => toChamber(record, 'en'));
import AboutChambers from './AboutChambers.astro';

let container: Awaited<ReturnType<typeof AstroContainer.create>>;

beforeAll(async () => {
	stubBackendChambers();
	container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
});

const BANGLA = /[ঀ-৲৴-৿]/;

describe('About page: where the doctor sees patients', () => {
	test('has a heading and a card for every chamber with its name, address, days, hours and fee', async () => {
		const html = await container.renderToString(AboutChambers);
		expect(html).toContain('id="about-chambers-heading"');
		expect(html).toContain('Where I See Patients');
		expect((html.match(/data-chamber-card/g) ?? []).length).toBeGreaterThanOrEqual(CHAMBERS.length);
		for (const chamber of CHAMBERS) {
			expect(html).toContain(chamber.name);
			expect(html).toContain(chamber.address);
			expect(html).toContain(chamber.offlineFee);
		}
		expect(html).toMatch(/Mon to Fri/);
		expect(html).toMatch(/11:00\s?AM/);
	});

	test('the online video consultation is a card too, with its fee and hours', async () => {
		const html = await container.renderToString(AboutChambers);
		expect(html).toContain('data-chamber-card="online"');
		expect(html).toContain(ONLINE_CONSULTATION_FEE);
	});

	test('a button leads to booking an appointment', async () => {
		const html = await container.renderToString(AboutChambers);
		expect(html).toMatch(/<a[^>]*href="\/book-appointment"[^>]*data-chambers-book|<a[^>]*data-chambers-book[^>]*href="\/book-appointment"/);
	});

	test('is a carousel with arrows, and every card links to booking with its place chosen', async () => {
		const html = await container.renderToString(AboutChambers);
		expect(html).toMatch(/<[^>]*data-chamber-carousel[^>]*data-carousel-edges|<[^>]*data-carousel-edges[^>]*data-chamber-carousel/);
		expect(html).toContain('data-carousel-prev');
		expect(html).toContain('data-carousel-next');
		for (const chamber of CHAMBERS) expect(html).toContain(`href="/book-appointment?chamber=${chamber.id}#contact-info"`);
		expect(html).toContain('href="/book-appointment?type=online#contact-info"');
	});

	test('the buttons are the same slate bar with the dark arrow badge as the Expertise cards', async () => {
		const html = await container.renderToString(AboutChambers);
		const links = html.match(/<a[^>]*data-chamber-choice[^>]*>[\s\S]*?<\/a>/g) ?? [];
		expect(links.length).toBeGreaterThanOrEqual(3);
		for (const link of links) {
			expect(link).toContain('rounded-2xl');
			expect(link).toContain('bg-feature');
			expect(link).toContain('data-arrow-badge');
			expect(link).toContain('bg-brand');
			expect(link).not.toContain('bg-white');
		}
	});

	test('a card has no photo block until a photo is uploaded', async () => {
		const html = await container.renderToString(AboutChambers);
		expect(html).not.toContain('data-chamber-photo');
	});

	test('the cards are laid out with room between the hours and the fee', async () => {
		const html = await container.renderToString(AboutChambers);
		for (const card of html.match(/<li[^>]*data-chamber-card[^>]*>/g) ?? []) expect(card).toContain('shrink-0');
		expect(html).toContain('data-chamber-footer');
	});

	test('the Book an Appointment button above the cards is the same bar with an arrow badge', async () => {
		const html = await container.renderToString(AboutChambers);
		const link = html.match(/<a[^>]*data-chambers-book[^>]*>[\s\S]*?<\/a>/)?.[0] ?? '';
		expect(link).toContain('bg-surface');
		expect(link).toContain('data-arrow-badge');
		expect(link).toContain('bg-brand');
	});

	test('the section is a slate panel like Timing for Appointments, with light cards inside', async () => {
		const html = await container.renderToString(AboutChambers);
		const panel = html.match(/<[^>]*data-chambers-panel[^>]*>/)?.[0] ?? '';
		expect(panel).toContain('bg-feature');
		expect(panel).toContain('rounded-3xl');
		for (const card of html.match(/<li[^>]*data-chamber-card[^>]*>/g) ?? []) expect(card).toContain('bg-surface');
		const heading = html.match(/<h2[^>]*id="about-chambers-heading"[^>]*>/)?.[0] ?? '';
		expect(heading).toContain('text-surface');
	});

	test('in Bangla the labels are Bangla and the booking link is the Bangla page', async () => {
		const html = await container.renderToString(AboutChambers, { locals: { locale: 'bn' } });
		expect(html).toMatch(/<a[^>]*href="\/bn\/book-appointment"/);
		const text = html.replace(/<[^>]+>/g, ' ');
		expect(text).toMatch(BANGLA);
		expect(html).toContain('আমি যেখানে রোগী দেখি');
	});
});
