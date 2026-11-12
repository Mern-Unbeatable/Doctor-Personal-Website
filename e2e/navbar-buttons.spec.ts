import { expect, test } from '@playwright/test';

/** The language switch, Login and Contact buttons in the navbar look like one family: same height, same corners, even gaps. */
for (const width of [1920, 1440, 1280, 1100]) {
	for (const path of ['/', '/about', '/bn']) {
		test(`${path} at ${width}px: the three controls have the same height and corners, are lined up, and have even gaps`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await page.goto(path);
			await page.evaluate(() => document.fonts.ready);
			const parts = await page.evaluate(() => {
				const pick = (selector: string) => {
					const el = document.querySelector(selector) as HTMLElement;
					const r = el.getBoundingClientRect();
					return { top: r.top, left: r.left, right: r.right, height: r.height, radius: parseFloat(getComputedStyle(el).borderTopLeftRadius) };
				};
				return [pick('[data-lang-switch]'), pick('[data-login-trigger]'), pick('[data-navbar-bar] a[href$="/contact"]')];
			});
			const [lang, login, contact] = parts as [(typeof parts)[0], (typeof parts)[0], (typeof parts)[0]];
			expect(Math.abs(lang.height - login.height), 'lang vs login height').toBeLessThanOrEqual(1);
			expect(Math.abs(login.height - contact.height), 'login vs contact height').toBeLessThanOrEqual(1);
			expect(Math.abs(lang.top - login.top), 'aligned tops').toBeLessThanOrEqual(1);
			expect(Math.abs(login.top - contact.top), 'aligned tops').toBeLessThanOrEqual(1);
			expect(lang.radius).toBe(login.radius);
			expect(login.radius).toBe(contact.radius);
			const gapOne = login.left - lang.right;
			const gapTwo = contact.left - login.right;
			expect(Math.abs(gapOne - gapTwo), 'even gaps').toBeLessThanOrEqual(1);
			expect(gapOne).toBeGreaterThanOrEqual(8);
		});
	}
}

test('the language switch fills its pill: its options are nearly as tall as the pill', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 800 });
	await page.goto('/');
	const ratio = await page.evaluate(() => {
		const group = document.querySelector('[data-lang-switch]') as HTMLElement;
		const option = group.querySelector('[data-lang]') as HTMLElement;
		return option.getBoundingClientRect().height / group.getBoundingClientRect().height;
	});
	expect(ratio).toBeGreaterThan(0.8);
});
