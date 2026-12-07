import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import {
	FEES_HEADING,
	FEES_LAYOUT,
	FEES_SUBTITLE,
	splitPrice,
} from '../../lib/fees/content';
import { ALL_FEE_PLANS, FEE_PLANS, ONLINE_FEE_PLANS } from '../../lib/fees/sample';
import ConsultationFees from './ConsultationFees.astro';

let html = '';

beforeAll(async () => {
	const renderers = await loadRenderers([getSvelteRenderer()]);
	const container = await AstroContainer.create({ renderers });
	html = await container.renderToString(ConsultationFees, { props: { items: ALL_FEE_PLANS } });
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

/** One chunk of markup per plan card; fails if the cards are missing. */
function cardChunks(source: string): string[] {
	const chunks = source.split('data-fee-card').slice(1);
	// the offline cards come first, then the online ones (hidden until Online is chosen)
	expect(chunks, 'cards must render').toHaveLength(FEE_PLANS.length + ONLINE_FEE_PLANS.length);
	return chunks.slice(0, FEE_PLANS.length);
}

/** Opening <li> tag of every plan card, in order. */
function cardTags(source: string): string[] {
	const tags = source.match(/<li[^>]*data-fee-card[^>]*>/g) ?? [];
	expect(tags, 'cards must render').toHaveLength(FEE_PLANS.length + ONLINE_FEE_PLANS.length);
	return tags.slice(0, FEE_PLANS.length);
}

const featuredIndex = FEE_PLANS.findIndex((plan) => plan.featured);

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

describe('ConsultationFees: no separate Offline / Online fee cards', () => {
	test('the two fee cards above the packages are gone: the packages carry the prices', () => {
		expect(html).not.toContain('data-consultation-fee');
		expect(html).not.toContain('data-consultation-chamber');
		expect(html).not.toContain('data-consultation-amount');
		expect(html).not.toContain('Offline Consultation');
		expect(html).not.toContain('Online Video Consultation');
		expect(html).not.toContain('In person at the chamber');
	});

	test('the Offline | Online toggle sits right under the subtitle, with no extra Packages heading', () => {
		expect(html).not.toMatch(/<h3[^>]*>\s*Packages\s*<\/h3>/);
		const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? '';
		expect(header).toContain('mb-8');
		expect(header).not.toContain('laptop:mb-20');
		expect(html).toContain('data-package-tab="offline"');
		expect(html).toContain('data-package-tab="online"');
	});
});

describe('ConsultationFees: cards', () => {
	test('renders one card per plan with its name', () => {
		cardChunks(html).forEach((chunk, index) => {
			expect(chunk).toContain(FEE_PLANS[index]!.name);
		});
	});

	test('all cards share the same top edge: the featured card is not lifted', () => {
		for (const tag of cardTags(html)) {
			expect(tag).not.toMatch(/translate-y/);
		}
	});

	test('featured card is the filled slate one; the others have a teal outline', () => {
		cardTags(html).forEach((tag, index) => {
			if (index === featuredIndex) {
				expect(tag).toContain('bg-feature');
			} else {
				expect(tag).toContain('border-brand-soft');
				expect(tag).not.toContain('bg-feature');
			}
		});
	});
});

describe('ConsultationFees: price', () => {
	test('currency symbol is a separate, smaller element from the amount', () => {
		cardChunks(html).forEach((chunk, index) => {
			const { currency, amount } = splitPrice(FEE_PLANS[index]!.price);
			expect(chunk).toMatch(new RegExp(`data-fee-currency[^>]*>\\s*\\${currency}\\s*<`));
			expect(chunk).toMatch(new RegExp(`data-fee-amount[^>]*>\\s*${amount}\\s*<`));
			expect(chunk).toContain('data-fee-period');
		});
	});
});

describe('ConsultationFees: included list', () => {
	test('uses outlined cross icons, not "+" text characters', () => {
		for (const chunk of cardChunks(html)) {
			expect(chunk.match(/data-fee-icon/g)).toHaveLength(4);
			expect(chunk).not.toMatch(/>\s*\+\s*</);
		}
	});

	test('lists every feature of the plan', () => {
		cardChunks(html).forEach((chunk, index) => {
			for (const feature of FEE_PLANS[index]!.features) {
				expect(chunk).toContain(feature.replaceAll('&', '&amp;'));
			}
		});
	});
});

describe('ConsultationFees: Get Started button', () => {
	test('is a full-width outlined button linking to booking', () => {
		cardChunks(html).forEach((chunk, index) => {
			const cta = openingTag(chunk, 'data-fee-cta');
			expect(cta).toContain(`href="${FEE_PLANS[index]!.cta.href}?type=${FEE_PLANS[index]!.category ?? 'offline'}&amp;plan=${FEE_PLANS[index]!.id}"`);
			expect(cta).toContain('rounded-xl');
			expect(cta).toMatch(/\bborder\b/);
			expect(cta).toContain('w-full');
		});
	});

	test('ends with a large dark arrow badge', () => {
		for (const chunk of cardChunks(html)) {
			const badge = openingTag(chunk, 'data-arrow-badge');
			expect(badge).toContain('bg-brand');
			expect(badge).toContain('size-15.5');
		}
	});
});
