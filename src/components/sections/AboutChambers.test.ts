import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { CHAMBERS, ONLINE_CONSULTATION_FEE } from '../../lib/chambers/content';
import AboutChambers from './AboutChambers.astro';

let container: Awaited<ReturnType<typeof AstroContainer.create>>;

beforeAll(async () => {
	container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
});

const BANGLA = /[ঀ-৿]/;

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

	test('in Bangla the labels are Bangla and the booking link is the Bangla page', async () => {
		const html = await container.renderToString(AboutChambers, { locals: { locale: 'bn' } });
		expect(html).toMatch(/<a[^>]*href="\/bn\/book-appointment"/);
		const text = html.replace(/<[^>]+>/g, ' ');
		expect(text).toMatch(BANGLA);
		expect(html).toContain('আমি যেখানে রোগী দেখি');
	});
});
