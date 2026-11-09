import { expect, test } from '@playwright/test';

const CASES = [
	{ path: '/blog/understanding-diabetes-early-signs-and-prevention', label: 'Back to Blog', to: '/blog' },
	{ path: '/blog/thyroid-health-spotting-problems-early', label: 'Back to Blog', to: '/blog' },
	{ path: '/services/general-medicine-consultation', label: 'Back to Services', to: '/services' },
	{ path: '/services/diabetes-screening-management', label: 'Back to Services', to: '/services' },
] as const;

for (const { path, label, to } of CASES) {
	test(`${path} has a "${label}" link that returns to ${to}`, async ({ page }) => {
		await page.goto(path);
		const link = page.getByRole('link', { name: label, exact: true });
		await expect(link).toBeVisible();
		await expect(link).toHaveAttribute('href', to);
		await link.click();
		await expect(page).toHaveURL(new RegExp(`${to}/?$`));
	});
}

test('the back link sits above the title and keeps the page start position', async ({ page }) => {
	for (const width of [1910, 375]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/blog/understanding-diabetes-early-signs-and-prevention');
		const { linkBottom, titleTop } = await page.evaluate(() => ({
			linkBottom: document.querySelector('main a[href="/blog"]')!.getBoundingClientRect().bottom,
			titleTop: document.querySelector('main h1')!.getBoundingClientRect().top,
		}));
		expect(linkBottom).toBeLessThanOrEqual(titleTop);
	}
});

test('a long blog title plus the back link never runs into the photo on phones', async ({ page }) => {
	for (const width of [375, 320]) {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/blog/living-well-with-high-cholesterol-diet-activity-and-medicines');
		await page.evaluate(() => document.fonts.ready);
		const gap = await page.evaluate(
			() => document.querySelector('main figure img')!.getBoundingClientRect().top - document.querySelector('main h1')!.getBoundingClientRect().bottom,
		);
		expect(gap, `${width}px`).toBeGreaterThanOrEqual(12);
	}
});
