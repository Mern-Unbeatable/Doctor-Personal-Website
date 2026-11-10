import { expect, test } from '@playwright/test';
import { BLOG_POSTS } from '../src/lib/blog/content';
import { CASE_STUDIES_PAGE } from '../src/lib/case-studies/content';
import { EXPERTISE_PAGE_CARDS } from '../src/lib/expertise/content';
import { SERVICES_PAGE_CARDS } from '../src/lib/services-page/content';

/**
 * On a detail page the headline sits in the pale band and the big photo is pulled up under it. A long headline
 * (three lines on a small phone) must never run into that photo: keep a clear gap on every page and screen.
 */
const WIDTHS = [320, 375, 425, 768, 1024, 1440] as const;
const MIN_GAP_PX = 12;

const PAGES = [
	...BLOG_POSTS.map((p) => `/blog/${p.slug}`),
	...CASE_STUDIES_PAGE.map((p) => `/case-study/${p.slug}`),
	...SERVICES_PAGE_CARDS.map((p) => `/services/${p.slug}`),
	...EXPERTISE_PAGE_CARDS.map((p) => `/areas-of-expertise/${p.slug}`),
];

for (const width of WIDTHS) {
	test(`detail pages at ${width}px: every headline clears the photo under it`, async ({ page }) => {
		await page.setViewportSize({ width, height: 858 });
		const tight: string[] = [];
		for (const path of PAGES) {
			await page.goto(path);
			await page.evaluate(() => document.fonts.ready);
			const gap = await page.evaluate(() => {
				const title = document.querySelector('main article h1')!.getBoundingClientRect();
				const photo = document.querySelector('main article figure img')!.getBoundingClientRect();
				return photo.top - title.bottom;
			});
			if (gap < MIN_GAP_PX) tight.push(`${path}: ${Math.round(gap)}px`);
		}
		expect(tight, 'pages where the headline is too close to (or over) the photo').toEqual([]);
	});
}

test('short headlines keep the photo exactly where it was (pinned to the About page position)', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 858 });
	await page.goto(`/blog/${BLOG_POSTS[0]!.slug}`);
	const blog = await page.evaluate(() => document.querySelector('main article figure img')!.getBoundingClientRect().top);
	await page.goto(`/case-study/${CASE_STUDIES_PAGE[0]!.slug}`);
	const study = await page.evaluate(() => document.querySelector('main article figure img')!.getBoundingClientRect().top);
	expect(Math.abs(blog - study), 'photos start at the same height').toBeLessThanOrEqual(1);
});
