import { expect, test } from '@playwright/test';

/**
 * Detail pages put a photo beside a list ("split" sections). On a small laptop the two used to be wider than
 * the page column, so the photo (or the text) ran past the right edge. They must always fit, side by side
 * without touching, at every width.
 */
const PAGES = [
	'/blog/understanding-diabetes-early-signs-and-prevention',
	'/services/general-medicine-consultation',
	'/case-study/comprehensive-diabetes-management',
	'/areas-of-expertise/hypertension-management',
] as const;
const WIDTHS = [320, 425, 768, 1020, 1024, 1100, 1180, 1280, 1440] as const;
const MIN_GAP_PX = 24;

for (const path of PAGES) {
	for (const width of WIDTHS) {
		test(`${path} at ${width}px: photo and text stay inside the column and clear of each other`, async ({ page }) => {
			await page.setViewportSize({ width, height: 858 });
			await page.goto(path);
			await page.addStyleTag({ content: 'main article, main section { content-visibility: visible !important; }' });
			const result = await page.evaluate(() => {
				// The photo + text rows live in the content sections (not in the page's top band).
				const rows = [...document.querySelectorAll('main article section')]
					.map((section) => section.firstElementChild as HTMLElement)
					.filter((row) => row && row.children.length === 2 && row.querySelector('figure') && [...row.children].some((c) => c.tagName === 'DIV'));
				const problems: string[] = [];
				for (const row of rows) {
					const column = row.parentElement!.getBoundingClientRect();
					const [first, second] = [...row.children].map((c) => c.getBoundingClientRect());
					for (const [name, box] of [['first', first!], ['second', second!]] as const) {
						if (box.right > column.right + 1) problems.push(`${name} block runs ${Math.round(box.right - column.right)}px past the right edge`);
						if (box.left < column.left - 1) problems.push(`${name} block runs ${Math.round(column.left - box.left)}px past the left edge`);
					}
					// Side by side = they share some height; stacked blocks do not.
					const sideBySide = first!.top < second!.bottom - 1 && second!.top < first!.bottom - 1;
					if (sideBySide) {
						const gap = Math.max(second!.left - first!.right, first!.left - second!.right);
						if (gap < 24) problems.push(`only ${Math.round(gap)}px between the photo and the text`);
					}
				}
				return { count: rows.length, problems, sideways: document.documentElement.scrollWidth > innerWidth };
			});
			expect(result.count, 'this page has photo + text sections').toBeGreaterThan(0);
			expect(result.problems).toEqual([]);
			expect(result.sideways, 'sideways scroll').toBe(false);
		});
	}
}

test('on a large laptop and desktop the photo is still the approved size and sits at the right edge', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 858 });
	await page.goto('/blog/understanding-diabetes-early-signs-and-prevention');
	await page.addStyleTag({ content: 'main article, main section { content-visibility: visible !important; }' });
	const figure = await page.locator('main article section figure').first().boundingBox();
	const column = await page.locator('main article section figure').first().evaluate((el) => el.parentElement!.parentElement!.getBoundingClientRect().right);
	expect(Math.round(figure!.width)).toBe(512);
	expect(Math.round(figure!.x + figure!.width)).toBe(Math.round(column));
	void MIN_GAP_PX;
});
