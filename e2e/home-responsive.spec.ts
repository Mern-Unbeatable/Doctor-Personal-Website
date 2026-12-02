import { expect, test, type Page } from '@playwright/test';

/**
 * Home page across Laptop L (1440), Laptop (1020), Tablet (768), Mobile L (425), M (375) and S (320).
 * Desktop (1280 and up) is the approved design, so these checks mostly protect the smaller screens.
 */
const WIDTHS = [1440, 1020, 768, 425, 375, 320] as const;
const PHONES = [425, 375, 320] as const;
/** The Contact button sits in the bar from this width; below it, it lives in the menu (the language switch needs the room). */
const CONTACT_IN_BAR_FROM = 480;

type Rect = { x: number; y: number; width: number; height: number };
const overlap = (a: Rect, b: Rect) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

async function openHome(page: Page, width: number, height = 858) {
	await page.setViewportSize({ width, height });
	await page.goto('/');
	await page.evaluate(() => document.fonts.ready);
	await expect(page.locator('html')).toHaveAttribute('data-nav-ready', '');
}

const rect = async (page: Page, selector: string): Promise<Rect> => (await page.locator(selector).first().boundingBox())!;

test.describe('whole page', () => {
	for (const width of WIDTHS) {
		test(`${width}px: nothing makes the page scroll sideways`, async ({ page }) => {
			await openHome(page, width);
			await page.addStyleTag({ content: 'main > section { content-visibility: visible !important; }' });
			expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
		});
	}
});

test.describe('navbar', () => {
	for (const width of WIDTHS) {
		test(`${width}px: every part sits inside the bar with a comfortable edge, nothing clipped`, async ({ page }) => {
			await openHome(page, width);
			const result = await page.evaluate(() => {
				const bar = document.querySelector('[data-navbar-bar]')!.getBoundingClientRect();
				const flatten = (el: Element): Element[] => (getComputedStyle(el).display === 'contents' ? [...el.children].flatMap(flatten) : [el]);
				const parts = [...document.querySelectorAll('[data-navbar-bar] > *')]
					.flatMap(flatten)
					.filter((el) => !el.hasAttribute('data-mobile-nav-panel') && getComputedStyle(el).display !== 'none' && (el as HTMLElement).offsetParent !== null);
				const problems: string[] = [];
				for (const part of parts) {
					const r = part.getBoundingClientRect();
					if (r.right > bar.right - 11) problems.push(`${part.tagName} right edge ${Math.round(bar.right - r.right)}px from the bar edge`);
					if (r.left < bar.left + 11) problems.push(`${part.tagName} left edge ${Math.round(r.left - bar.left)}px from the bar edge`);
				}
				const clipped = [...document.querySelectorAll('[data-navbar-bar] a, [data-navbar-bar] button')].filter((el) => (el as HTMLElement).offsetParent !== null && el.scrollWidth > el.clientWidth + 1);
				for (const el of clipped) problems.push(`clipped text in ${el.textContent?.trim()}`);
				const first = parts[0]!.getBoundingClientRect();
				const last = parts.at(-1)!.getBoundingClientRect();
				return { problems, leftGap: first.left - bar.left, rightGap: bar.right - last.right };
			});
			expect(result.problems).toEqual([]);
			// The bar's content is centred: left and right gaps match.
			expect(Math.abs(result.leftGap - result.rightGap)).toBeLessThanOrEqual(2);
		});
	}

	for (const width of PHONES) {
		test(`${width}px: the menu is one tidy button, and the Contact button only shows when it fits`, async ({ page }) => {
			await openHome(page, width);
			const toggle = page.locator('[data-mobile-nav-toggle]');
			await expect(toggle).toBeVisible();
			await expect(toggle).toHaveAttribute('aria-expanded', 'false');
			await expect(toggle).toHaveAttribute('aria-controls', 'mobile-nav');
			const box = (await toggle.boundingBox())!;
			expect(box.width, 'tap target width').toBeGreaterThanOrEqual(40);
			expect(box.height, 'tap target height').toBeGreaterThanOrEqual(40);
			await expect(page.locator('[data-navbar-bar] a[href="/contact"]:visible')).toHaveCount(width >= CONTACT_IN_BAR_FROM ? 1 : 0);
			await expect(page.locator('[data-mobile-nav-panel]')).toBeHidden();
		});

		test(`${width}px: opening the menu shows a card with every page and the Contact button`, async ({ page }) => {
			await openHome(page, width);
			await page.locator('[data-mobile-nav-toggle]').click();
			const panel = page.locator('[data-mobile-nav-panel]');
			await expect(panel).toBeVisible();
			await expect(page.locator('[data-mobile-nav-toggle]')).toHaveAttribute('aria-expanded', 'true');
			for (const name of ['Home', 'About', 'Blog', 'Services']) await expect(panel.getByRole('link', { name, exact: true })).toBeVisible();
			await expect(panel.getByRole('link', { name: 'Home', exact: true })).toHaveAttribute('aria-current', 'page');
			if (width < CONTACT_IN_BAR_FROM) await expect(panel.getByRole('link', { name: /Contact/ })).toBeVisible();
			else await expect(page.locator('[data-navbar-bar] > div:not([data-mobile-nav-panel]) a[href="/contact"]')).toBeVisible();
			const box = (await panel.boundingBox())!;
			expect(box.x, 'panel left').toBeGreaterThanOrEqual(8);
			expect(box.x + box.width, 'panel right').toBeLessThanOrEqual(width - 8);
			const bar = await rect(page, '[data-navbar-bar]');
			expect(box.y, 'panel sits just under the bar').toBeGreaterThan(bar.y + bar.height);
			expect(box.y - (bar.y + bar.height), 'gap under the bar').toBeLessThan(16);
			for (const link of await panel.getByRole('link').all()) expect((await link.boundingBox())!.height, 'tap target (44px, allowing for sub-pixel rounding)').toBeGreaterThanOrEqual(43.5);
		});

		test(`${width}px: tapping outside the menu, pressing Escape, or choosing a page closes it`, async ({ page }) => {
			await openHome(page, width);
			const toggle = page.locator('[data-mobile-nav-toggle]');
			const panel = page.locator('[data-mobile-nav-panel]');

			await toggle.click();
			await expect(panel).toBeVisible();
			await page.mouse.click(width / 2, 700); // the hero, far from the menu
			await expect(panel).toBeHidden();
			await expect(toggle).toHaveAttribute('aria-expanded', 'false');

			await toggle.click();
			await expect(panel).toBeVisible();
			await page.keyboard.press('Escape');
			await expect(panel).toBeHidden();
			await expect(toggle).toBeFocused();

			await toggle.click();
			await toggle.click(); // the button toggles
			await expect(panel).toBeHidden();

			await toggle.click();
			await panel.getByRole('link', { name: 'Blog', exact: true }).click();
			await expect(page).toHaveURL(/\/blog$/);
			await expect(page.locator('[data-mobile-nav-panel]')).toBeHidden();
		});
	}

	test('tablet and wider show the links in the bar and no menu button', async ({ page }) => {
		for (const width of [768, 1020, 1440]) {
			await openHome(page, width);
			await expect(page.locator('[data-mobile-nav-toggle]')).toBeHidden();
			await expect(page.locator('[data-navbar-link]:visible')).toHaveCount(4);
		}
	});

	test('growing the window closes an open phone menu', async ({ page }) => {
		await openHome(page, 375);
		await page.locator('[data-mobile-nav-toggle]').click();
		await expect(page.locator('[data-mobile-nav-panel]')).toBeVisible();
		await page.setViewportSize({ width: 1020, height: 858 });
		await expect(page.locator('[data-mobile-nav-panel]')).toBeHidden();
	});
});

test.describe('hero', () => {
	for (const width of [768, 1020, 425, 375, 320]) {
		test(`${width}px: the button and the stats are fully inside the hero and not covered by the photo`, async ({ page }) => {
			await openHome(page, width);
			const hero = await rect(page, '#hero');
			const photo = await rect(page, '#hero img');
			const actions = await rect(page, '[data-hero-actions]');
			expect(actions.y + actions.height, 'actions inside the hero').toBeLessThanOrEqual(hero.y + hero.height - 8);
			const cta = await rect(page, '[data-hero-actions] a');
			expect(cta.y + cta.height, 'button inside the hero').toBeLessThanOrEqual(hero.y + hero.height - 8);
			const stats = page.locator('[data-hero-actions] [data-stat], [data-hero-actions] > :last-child');
			const statBox = (await stats.last().boundingBox())!;
			expect(overlap(photo, statBox), 'stats vs photo').toBe(false);
			if (width < 768) {
				// On a phone the button comes up over the faded-out bottom of the photo (the last 22% of it, which fades to nothing),
				// so it is on the first screen. It never covers the person.
				expect(cta.y, 'button over the faded bottom of the photo only').toBeGreaterThanOrEqual(photo.y + photo.height * 0.78);
			} else {
				expect(overlap(photo, cta), 'button vs photo').toBe(false);
			}
		});
	}

	for (const width of PHONES) {
		test(`${width}px: the name looks like the desktop one (one line, same gradient) with the credentials under it on the right`, async ({ page }) => {
				await openHome(page, width);
				const m = await page.evaluate(() => {
					const span = document.querySelector('#hero-heading span') as HTMLElement;
					const range = document.createRange();
					range.selectNodeContents(span);
					const text = range.getBoundingClientRect();
					const credentials = document.querySelector('#hero-heading')!.parentElement!.querySelector('p')!;
					const cred = credentials.getBoundingClientRect();
					const box = span.getBoundingClientRect();
					return { image: getComputedStyle(span).backgroundImage, lines: Math.round(text.height / Number.parseFloat(getComputedStyle(span).fontSize)), textRight: text.right, boxRight: box.right, credRight: cred.right, credTop: cred.top, textBottom: text.bottom, textAlign: getComputedStyle(credentials).textAlign };
				});
				expect(m.image).toContain('rgb(95, 115, 123)');
				expect(m.lines, 'name on one line').toBeLessThanOrEqual(1);
				expect(m.textRight, 'name fits its box').toBeLessThanOrEqual(m.boxRight + 1);
				expect(m.textAlign).toBe('right');
				expect(m.credTop, 'credentials under the name').toBeGreaterThan(m.textBottom - 4);
			});
		}

	test('on a phone the Book Appointment button is on the first screen, without scrolling', async ({ page }) => {
		for (const [width, height] of [[425, 745], [375, 812], [320, 640]] as const) {
			await openHome(page, width, height);
			const cta = await rect(page, '[data-hero-actions] a');
			expect(cta.y + cta.height, `${width}x${height} button bottom`).toBeLessThanOrEqual(height);
		}
	});

	test('the hero height follows its content on a phone, so nothing is cut off', async ({ page }) => {
		for (const [width, height] of [[375, 600], [320, 568], [425, 700]] as const) {
			await openHome(page, width, height);
			const stats = (await page.locator('[data-hero-actions] > :last-child').boundingBox())!;
			const hero = await rect(page, '#hero');
			const cta = await rect(page, '[data-hero-actions] a');
			expect(cta.y + cta.height, `${width}x${height} button`).toBeLessThanOrEqual(hero.y + hero.height - 8);
			expect(stats.y + stats.height, `${width}x${height} stats`).toBeLessThanOrEqual(hero.y + hero.height - 8);
			expect(hero.height, `${width}x${height} taller than one screen when the content needs it`).toBeGreaterThan(height * 0.9);
		}
	});

	test('desktop keeps its approved layout: stats stay beside the photo, hero fills the screen', async ({ page }) => {
		await openHome(page, 1440, 900);
		const hero = await rect(page, '#hero');
		expect(Math.round(hero.height)).toBe(900);
		const photo = await rect(page, '#hero img');
		expect(photo.y + photo.height).toBeGreaterThan(890);
	});
});

test.describe('carousels', () => {
	for (const [section, panel] of [
		['services', '[data-services-panel]'],
		['reviews', '[data-reviews-panel]'],
	] as const) {
		for (const width of [768, 425, 375, 320]) {
			test(`${section} at ${width}px: the first card fits the panel completely, with its edge and arrow badge`, async ({ page }) => {
				await openHome(page, width);
				const track = page.locator(`#${section} [data-carousel-track]`);
				await track.scrollIntoViewIfNeeded();
				const trackBox = (await track.boundingBox())!;
				const card = (await track.locator('[data-carousel-card]').first().boundingBox())!;
				expect(card.x, 'left edge').toBeGreaterThanOrEqual(trackBox.x - 1);
				expect(card.x + card.width, 'right edge').toBeLessThanOrEqual(trackBox.x + trackBox.width + 1);
				const panelBox = (await page.locator(panel).boundingBox())!;
				expect(card.x + card.width, 'inside the panel padding').toBeLessThanOrEqual(panelBox.x + panelBox.width - 12);
				// No sliver of the next card shows beside it (on a tablet the services row holds two whole cards).
				const next = track.locator('[data-carousel-card]').nth(section === 'services' && width === 768 ? 2 : 1);
				const nextBox = (await next.boundingBox())!;
				expect(nextBox.x, 'next card is out of view').toBeGreaterThanOrEqual(trackBox.x + trackBox.width - 1);
			});
		}
	}

	test('services: from tablet width two whole cards share the row; on a phone one card fills it', async ({ page }) => {
		await openHome(page, 768);
		const track = page.locator('#services [data-carousel-track]');
		await track.scrollIntoViewIfNeeded();
		const trackBox = (await track.boundingBox())!;
		const cards = track.locator('[data-carousel-card]');
		const first = (await cards.nth(0).boundingBox())!;
		const second = (await cards.nth(1).boundingBox())!;
		expect(second.x + second.width).toBeLessThanOrEqual(trackBox.x + trackBox.width + 1);
		expect(Math.abs(first.width - second.width)).toBeLessThan(2);
		await openHome(page, 375);
		const phoneTrack = page.locator('#services [data-carousel-track]');
		await phoneTrack.scrollIntoViewIfNeeded();
		const phone = (await phoneTrack.boundingBox())!;
		const card = (await phoneTrack.locator('[data-carousel-card]').first().boundingBox())!;
		expect(Math.abs(card.width - phone.width)).toBeLessThan(2);
	});

	test('the carousel buttons still move to the next card at every width', async ({ page }) => {
		for (const width of [1440, 768, 375]) {
			await openHome(page, width);
			const track = page.locator('#reviews [data-carousel-track]');
			await track.scrollIntoViewIfNeeded();
			const before = await track.evaluate((el) => el.scrollLeft);
			await page.locator('#reviews [data-carousel-next]').click();
			await expect.poll(() => track.evaluate((el) => el.scrollLeft), `${width}px`).toBeGreaterThan(before);
		}
	});

	test('reviews on a small laptop: the card keeps a gap from the panel edge instead of touching it', async ({ page }) => {
		for (const width of [1020, 1100, 1200]) {
			await openHome(page, width);
			const track = page.locator('#reviews [data-carousel-track]');
			await track.scrollIntoViewIfNeeded();
			const panel = (await page.locator('[data-reviews-panel]').boundingBox())!;
			const card = (await track.locator('[data-carousel-card]').first().boundingBox())!;
			expect(panel.x + panel.width - (card.x + card.width), `${width}px right gap`).toBeGreaterThanOrEqual(24);
		}
	});

	test('reviews on a large laptop and desktop keep the bleed to the right edge', async ({ page }) => {
		await openHome(page, 1440);
		const panelPadding = await page.locator('[data-reviews-panel]').evaluate((el) => getComputedStyle(el).paddingRight);
		expect(panelPadding).toBe('0px');
	});
});

test.describe('fees', () => {
	test('tablet: two plans on top, the third one centered below', async ({ page }) => {
		for (const width of [768, 900]) {
			await openHome(page, width);
			const cards = page.locator('#fees [data-package-panel="offline"] [data-fee-card]');
			await cards.first().scrollIntoViewIfNeeded();
			const [first, second, third] = await Promise.all([0, 1, 2].map(async (i) => (await cards.nth(i).boundingBox())!));
			expect(Math.abs(first.y - second.y), `${width}px first two share a row`).toBeLessThan(2);
			expect(third.y, `${width}px third is below`).toBeGreaterThan(first.y + first.height - 1);
			const list = (await cards.first().locator('xpath=..').boundingBox())!;
			expect(Math.abs(third.x + third.width / 2 - (list.x + list.width / 2)), `${width}px third is centered`).toBeLessThan(2);
		}
	});

	test('phones keep one column', async ({ page }) => {
		for (const width of PHONES) {
			await openHome(page, width);
			const cards = page.locator('#fees [data-package-panel="offline"] [data-fee-card]');
			const first = (await cards.nth(0).boundingBox())!;
			const second = (await cards.nth(1).boundingBox())!;
			expect(second.y).toBeGreaterThan(first.y + first.height - 1);
			expect(Math.abs(first.x - second.x)).toBeLessThan(2);
		}
	});
});

test.describe('case studies', () => {
	test('on a phone the text card hugs its content instead of leaving a big empty block', async ({ page }) => {
		for (const width of PHONES) {
			await openHome(page, width);
			const gap = await page.evaluate(() => {
				const body = document.querySelector('[data-case-body]')!;
				const title = body.querySelector('[data-case-title]')!.getBoundingClientRect();
				const bar = body.querySelector('[data-case-bar]')!.getBoundingClientRect();
				return bar.top - title.bottom;
			});
			expect(gap, `${width}px gap between title and button`).toBeLessThan(56);
		}
	});
});
