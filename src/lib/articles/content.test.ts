import { describe, expect, test } from 'vitest';
import {
	ARTICLES,
	ARTICLES_CARD_CTA,
	ARTICLES_CTA,
	ARTICLES_HEADING,
	ARTICLES_LAYOUT,
} from './content';

describe('articles content', () => {
	test('exposes Figma heading and CTAs', () => {
		expect(ARTICLES_HEADING).toBe('Read Articles');
		expect(ARTICLES_CTA.label).toBe('Read More');
		expect(ARTICLES_CARD_CTA).toBe('Read More');
	});

	test('defines two article cards with meta', () => {
		expect(ARTICLES).toHaveLength(2);
		expect(ARTICLES.map((a) => `${a.titleLead} ${a.titleRest}`)).toEqual([
			'Understanding Diabetes: Early Signs and Prevention',
			'Managing High Blood Pressure: Long-Term Heart Health',
		]);
		expect(ARTICLES_CTA.href).toBe('/blog');
		for (const article of ARTICLES) {
			expect(article.titleRest.length).toBeGreaterThan(0);
			expect(article.meta).toMatch(/min read/);
			expect(article.image.src).toMatch(/^\/assets\//);
			expect(article.href).toMatch(/^\/blog\//);
		}
	});

	test('exposes section landmarks', () => {
		expect(ARTICLES_LAYOUT.sectionId).toBe('articles');
		expect(ARTICLES_LAYOUT.headingId).toBe('articles-heading');
	});
});
