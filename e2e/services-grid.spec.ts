import { expect, test } from '@playwright/test';

/** Figma: the intro breaks after "support" into two balanced lines. */
for (const width of [1400, 1910]) {
	test(`services intro breaks after "support" into two lines at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/services');
		await page.evaluate(() => document.fonts.ready);
		const lines = await page.evaluate(() => {
			const p = document.querySelector('[data-services-intro]')!;
			const range = document.createRange();
			range.selectNodeContents(p);
			const rects = [...range.getClientRects()].filter((r) => r.width > 0);
			const tops = [...new Set(rects.map((r) => Math.round(r.top / 4)))];
			// Rebuild each visual line's text by walking words.
			const words = p.textContent!.trim().split(/\s+/);
			const out: string[][] = [];
			const probe = document.createRange();
			const node = p.firstChild!;
			let offset = 0;
			let lastTop = -1;
			for (const word of words) {
				const start = p.textContent!.indexOf(word, offset);
				probe.setStart(node, start);
				probe.setEnd(node, start + word.length);
				const top = Math.round(probe.getBoundingClientRect().top / 4);
				if (top !== lastTop) out.push([]);
				out[out.length - 1]!.push(word);
				lastTop = top;
				offset = start + word.length;
			}
			return { count: tops.length, text: out.map((l) => l.join(' ')) };
		});
		expect(lines.text).toHaveLength(2);
		expect(lines.text[0]!.endsWith('support')).toBe(true);
	});
}

test('service labels wrap onto two lines beside the arrow badge on laptop widths', async ({ page }) => {
	await page.setViewportSize({ width: 1400, height: 900 });
	await page.goto('/services');
	await page.evaluate(() => document.fonts.ready);
	const wrapped = await page.evaluate(() => {
		const title = document.querySelector('[data-service-title]') as HTMLElement;
		return title.getBoundingClientRect().height > parseFloat(getComputedStyle(title).lineHeight) * 1.5;
	});
	expect(wrapped).toBe(true);
});
