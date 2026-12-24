import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import {
	FEES_CHAMBER_LABEL,
	FEES_HEADING,
	FEES_LAYOUT,
	FEES_NO_CHAMBERS,
	FEES_SUBTITLE,
	splitPrice,
} from '../../lib/fees/content';
import { ALL_FEE_PLANS, FEE_PLANS, ONLINE_FEE_PLANS, SAMPLE_CHAMBERS, SQUARE_PLAN } from '../../lib/fees/sample';
import ConsultationFees from './ConsultationFees.astro';

let html = '';
let container: AstroContainer;

beforeAll(async () => {
	const renderers = await loadRenderers([getSvelteRenderer()]);
	container = await AstroContainer.create({ renderers });
	html = await container.renderToString(ConsultationFees, { props: { items: [SQUARE_PLAN, ...ALL_FEE_PLANS], chambers: SAMPLE_CHAMBERS } });
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

/** The markup of one tab panel. */
function panel(source: string, category: 'online' | 'offline'): string {
	const start = source.search(new RegExp(`<[a-z]+[^>]*data-package-panel="${category}"`));
	expect(start, `${category} panel must render`).toBeGreaterThanOrEqual(0);
	const rest = source.slice(start);
	const next = rest.slice(1).search(/<[a-z]+[^>]*data-package-panel=/);
	return next < 0 ? rest : rest.slice(0, next + 1);
}

/** One chunk of markup per online package card. */
function onlineChunks(source: string): string[] {
	const chunks = panel(source, 'online').split('data-fee-card').slice(1);
	expect(chunks, 'online cards must render').toHaveLength(ONLINE_FEE_PLANS.length);
	return chunks;
}

/** One chunk of markup per chamber card on the Offline side. */
function chamberChunks(source: string): string[] {
	const chunks = panel(source, 'offline').split('data-fee-card').slice(1);
	expect(chunks, 'chamber cards must render').toHaveLength(SAMPLE_CHAMBERS.length);
	return chunks;
}

const featuredIndex = ONLINE_FEE_PLANS.findIndex((plan) => plan.featured);

describe('ConsultationFees: header', () => {
	test('is a labelled section with the Figma heading and subtitle', () => {
		expect(html).toContain(`id="${FEES_LAYOUT.sectionId}"`);
		expect(html).toContain(`aria-labelledby="${FEES_LAYOUT.headingId}"`);
		expect(html).toContain(FEES_HEADING);
		expect(html).toContain(FEES_SUBTITLE);
	});

	test('subtitle is dark ink, not muted grey', () => {
		expect(openingTag(html, 'data-fees-subtitle')).toContain('text-ink');
	});
});

describe('ConsultationFees: Online | Offline toggle', () => {
	test('Online comes first and is the open tab; Offline is second and starts hidden', () => {
		expect(html.indexOf('data-package-tab="online"')).toBeLessThan(html.indexOf('data-package-tab="offline"'));
		expect(openingTag(html, 'data-package-tab="online"')).toContain('aria-selected="true"');
		expect(openingTag(html, 'data-package-panel="online"')).not.toMatch(/\shidden/);
		expect(openingTag(html, 'data-package-panel="offline"')).toMatch(/\shidden/);
	});

	test('sits right under the subtitle, with no extra Packages heading', () => {
		expect(html).not.toMatch(/<h3[^>]*>\s*Packages\s*<\/h3>/);
		const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? '';
		expect(header).toContain('mb-8');
	});
});

describe('ConsultationFees: online cards', () => {
	test('one card per online package, with its name and features', () => {
		onlineChunks(html).forEach((chunk, index) => {
			expect(chunk).toContain(ONLINE_FEE_PLANS[index]!.name);
			for (const feature of ONLINE_FEE_PLANS[index]!.features) expect(chunk).toContain(feature.replaceAll('&', '&amp;'));
		});
	});

	test('the offline packages are not shown as cards of their own', () => {
		for (const plan of FEE_PLANS) expect(html).not.toMatch(new RegExp(`>\\s*${plan.name}\\s*<`));
	});

	test('featured card is the filled slate one; the others have a teal outline', () => {
		onlineChunks(html).forEach((chunk, index) => {
			const tag = `<li data-fee-card${chunk.slice(0, chunk.indexOf('>') + 1)}`;
			expect(tag).not.toMatch(/translate-y/);
			if (index === featuredIndex) expect(tag).toContain('bg-feature');
			else expect(tag).toContain('border-brand-soft');
		});
	});

	test('currency symbol is a separate, smaller element from the amount', () => {
		onlineChunks(html).forEach((chunk, index) => {
			const { currency, amount } = splitPrice(ONLINE_FEE_PLANS[index]!.price);
			expect(chunk).toMatch(new RegExp(`data-fee-currency[^>]*>\\s*\\${currency}\\s*<`));
			expect(chunk).toMatch(new RegExp(`data-fee-amount[^>]*>\\s*${amount}\\s*<`));
			expect(chunk.match(/data-fee-icon/g)).toHaveLength(4);
		});
	});

	test('the button opens booking with Online and that package chosen', () => {
		onlineChunks(html).forEach((chunk, index) => {
			const plan = ONLINE_FEE_PLANS[index]!;
			const cta = openingTag(chunk, 'data-fee-cta');
			expect(cta).toContain(`href="${plan.cta.href}?type=online&amp;plan=${plan.id}"`);
			expect(cta).toContain('w-full');
			expect(openingTag(chunk, 'data-arrow-badge')).toContain('size-15.5');
		});
	});
});

describe('ConsultationFees: Offline side, one card per chamber', () => {
	test('a chamber list picks the card; the first chamber shows, the others wait hidden', () => {
		const offline = panel(html, 'offline');
		expect(offline).toContain(FEES_CHAMBER_LABEL);
		for (const chamber of SAMPLE_CHAMBERS) expect(offline).toContain(`<option value="${chamber.id}">${chamber.name}</option>`);
		chamberChunks(html).forEach((chunk, index) => {
			const tag = chunk.slice(0, chunk.indexOf('>'));
			expect(tag).toContain(`data-fee-chamber="${SAMPLE_CHAMBERS[index]!.id}"`);
			if (index === 0) expect(tag).not.toMatch(/\shidden/);
			else expect(tag).toMatch(/\shidden/);
		});
	});

	test('the card shows the chamber’s name, address, hours and own fee', () => {
		chamberChunks(html).forEach((chunk, index) => {
			const chamber = SAMPLE_CHAMBERS[index]!;
			const { amount } = splitPrice(chamber.offlineFee);
			expect(chunk).toContain(chamber.name);
			expect(chunk).toContain(chamber.address);
			expect(chunk).toContain('data-fee-schedule');
			expect(chunk).toMatch(new RegExp(`data-fee-amount[^>]*>\\s*${amount}\\s*<`));
		});
	});

	test('each chamber lists what its own plan includes; the plan’s price is never shown', () => {
		const [square, united] = chamberChunks(html);
		for (const feature of SQUARE_PLAN.features) expect(square).toContain(feature.replaceAll('&', '&amp;'));
		expect(square).not.toMatch(new RegExp(`data-fee-amount[^>]*>\\s*${splitPrice(SQUARE_PLAN.price).amount}\\s*<`));
		expect(united).not.toContain('data-fee-icon');
	});

	test('the button opens the booking form with that chamber chosen', () => {
		chamberChunks(html).forEach((chunk, index) => {
			expect(openingTag(chunk, 'data-fee-cta')).toContain(`href="/book-appointment?chamber=${SAMPLE_CHAMBERS[index]!.id}#contact-info"`);
		});
	});

	test('with no chambers the Offline side says so instead of showing an empty card', async () => {
		const empty = await container.renderToString(ConsultationFees, { props: { items: ALL_FEE_PLANS, chambers: [] } });
		expect(panel(empty, 'offline')).toContain(FEES_NO_CHAMBERS);
		expect(panel(empty, 'offline')).not.toContain('data-fee-card');
	});
});
