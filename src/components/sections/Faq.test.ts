import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { FAQ_CTA, FAQ_EMPTY, FAQ_HEADING, FAQ_LAYOUT, type FaqItem } from '../../lib/faq/content';
import Faq from './Faq.astro';

/** The questions come from the backend; the page is given these instead (see the `items` prop). */
const FAQ_ITEMS: FaqItem[] = [
	{ id: 'q1', question: 'How do I book an appointment?', answer: 'Use the booking form or call the clinic.' },
	{ id: 'q2', question: 'Do I need an appointment before visiting?', answer: 'Yes, appointments keep the waiting short.' },
	{ id: 'q3', question: 'Are online consultations available?', answer: 'Yes, by video.' },
];

let html = '';

beforeAll(async () => {
	const renderers = await loadRenderers([getSvelteRenderer()]);
	const container = await AstroContainer.create({ renderers });
	html = (await container.renderToString(Faq, { props: { items: FAQ_ITEMS } })).replaceAll('&#39;', "'");
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

/** One chunk of markup per question; fails if the items are missing. */
function itemChunks(source: string): string[] {
	const chunks = source.split('data-faq-item').slice(1);
	expect(chunks, 'items must render').toHaveLength(FAQ_ITEMS.length);
	return chunks;
}

/** Opening <details> tag of every item, in order. */
function itemTags(source: string): string[] {
	const tags = source.match(/<details[^>]*data-faq-item[^>]*>/g) ?? [];
	expect(tags, 'items must render').toHaveLength(FAQ_ITEMS.length);
	return tags;
}

describe('Faq: left column', () => {
	test('is a labelled section with the Figma heading', () => {
		expect(html).toContain(`id="${FAQ_LAYOUT.sectionId}"`);
		expect(html).toContain(`aria-labelledby="${FAQ_LAYOUT.headingId}"`);
		expect(html).toContain(FAQ_HEADING);
	});

	test('heading stays on one line and is bold', () => {
		const tag = openingTag(html, `id="${FAQ_LAYOUT.headingId}"`);
		expect(tag).not.toContain('max-w-[8ch]');
		expect(tag).toContain('font-bold');
	});

	test('"See More" is one dark button with an inline arrow, no inset badge', () => {
		const tag = openingTag(html, 'data-faq-cta');
		expect(tag).toContain(`href="${FAQ_CTA.href}"`);
		expect(tag).toContain('bg-brand');
		expect(tag).toContain('rounded-lg');
		const cta = html.slice(html.indexOf('data-faq-cta'), html.indexOf('</a>', html.indexOf('data-faq-cta')));
		expect(cta).toContain(FAQ_CTA.label);
		expect(cta.match(/<svg/g)).toHaveLength(1);
		expect(cta).not.toContain('data-arrow-badge');
	});

	test('questions column is slightly wider than the heading column on laptop', () => {
		expect(openingTag(html, 'data-faq-grid')).toContain('laptop:grid-cols-[minmax(0,0.77fr)_minmax(0,1fr)]');
	});
});

describe('Faq: questions', () => {
	test('renders every question with its answer', () => {
		itemChunks(html).forEach((chunk, index) => {
			expect(chunk).toContain(FAQ_ITEMS[index]!.question);
			expect(chunk).toContain(FAQ_ITEMS[index]!.answer);
		});
	});

	test('only the first item is open on load', () => {
		const tags = itemTags(html);
		tags.forEach((tag, index) => {
			expect(/\sopen[\s=>]/.test(tag), FAQ_ITEMS[index]!.id).toBe(index === 0);
		});
		expect(tags.filter((tag) => /\sopen[\s=>]/.test(tag))).toHaveLength(1);
	});

	test('each closed item has its own rail; the open card is a filled slate card', () => {
		for (const tag of itemTags(html)) {
			expect(tag).toContain('border-l');
			expect(tag).toContain('open:border-transparent');
			expect(tag).toContain('open:bg-feature');
		}
	});

	test('each item has a small marker pill on its left edge', () => {
		for (const chunk of itemChunks(html)) {
			expect(openingTag(chunk, 'data-faq-marker')).toContain('left-0');
		}
	});

	test('marker lives inside the summary so it stays visible while the item is closed', () => {
		for (const chunk of itemChunks(html)) {
			const summaryStart = chunk.indexOf('<summary');
			const summaryEnd = chunk.indexOf('</summary>');
			const marker = chunk.indexOf('data-faq-marker');
			expect(marker).toBeGreaterThan(summaryStart);
			expect(marker).toBeLessThan(summaryEnd);
		}
	});

	test('closed rails are straight lines; only the open card has rounded corners', () => {
		for (const tag of itemTags(html)) {
			expect(tag).toContain('rounded-none');
			expect(tag).toContain('open:rounded-[1.75rem]');
		}
	});

	test('answer is not squeezed into a narrow column', () => {
		for (const chunk of itemChunks(html)) {
			const answerStart = chunk.lastIndexOf('<p');
			expect(chunk.slice(answerStart, answerStart + 300)).not.toContain('max-w-');
		}
	});

	test('questions are large, regular weight', () => {
		for (const chunk of itemChunks(html)) {
			const question = openingTag(chunk, 'data-faq-question');
			expect(question).toContain('font-normal');
			expect(question).not.toContain('font-bold');
		}
	});
});

describe('Faq: no questions', () => {
	test('says so instead of showing an empty list', async () => {
		const container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
		const empty = await container.renderToString(Faq, { props: { items: [] } });
		expect(empty).toContain('data-faq-empty');
		expect(empty).toContain(FAQ_EMPTY);
		expect(empty).not.toContain('data-faq-item');
	});
});
