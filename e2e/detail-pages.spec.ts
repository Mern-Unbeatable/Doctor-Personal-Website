import { expect, test } from '@playwright/test';

const DETAILS = [
	{
		path: '/services/general-medicine-consultation',
		heading: /General Medicine Consultation/i,
	},
	{
		path: '/services/preventive-health-checkups',
		heading: /Preventive Health Checkups/i,
	},
	{
		path: '/areas-of-expertise/hypertension-management',
		heading: /Hypertension Management/i,
	},
	{
		path: '/areas-of-expertise/heart-thyroid-care',
		heading: /Heart & Thyroid Care/i,
	},
	{
		path: '/blog/understanding-diabetes-early-signs-and-prevention',
		heading: /Understanding Diabetes/i,
	},
	{
		path: '/blog/managing-high-blood-pressure-long-term-heart-health',
		heading: /Managing High Blood Pressure/i,
	},
	{
		path: '/case-study/comprehensive-diabetes-management',
		heading: /Comprehensive Diabetes Management/i,
	},
	{
		path: '/case-study/managing-type-2-diabetes-effectively',
		heading: /Managing Type 2 Diabetes/i,
	},
] as const;

test.describe('Detail pages', () => {
	for (const { path, heading } of DETAILS) {
		test(`${path} loads`, async ({ page }) => {
			const response = await page.goto(path);
			expect(response?.ok()).toBeTruthy();
			await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
		});
	}
});
