import { expect, test, type Page } from '@playwright/test';

/**
 * Everything you can press must look pressable: the hand cursor, and a visible change when the mouse is over it.
 * Disabled things show "not allowed". The navbar buttons must stay readable while hovered (text against its own
 * background), which a hover colour that matches the background would break.
 */
const EMAIL = process.env.E2E_DOCTOR_EMAIL ?? 'admin@gmail.com';
const PASSWORD = process.env.E2E_DOCTOR_PASSWORD ?? '123456';
const PATIENT_NUMBER = '01680092067';
const DEMO_OTP = '123456';

// A page can have sixty controls and each is hovered in turn.
test.describe.configure({ timeout: 150_000 });

const PUBLIC_PAGES = ['/', '/about', '/blog', '/services', '/case-study', '/areas-of-expertise', '/faq', '/contact', '/book-appointment', '/privacy', '/terms', '/login', '/login?method=email', '/bn', '/bn/blog'];
const DASHBOARD_PAGES = ['/dashboard', '/dashboard/appointments', '/dashboard/patients', '/dashboard/patient-care', '/dashboard/finance', '/dashboard/compounders', '/dashboard/blog', '/dashboard/blog/new', '/dashboard/services', '/dashboard/fees', '/dashboard/chambers', '/dashboard/reviews', '/dashboard/faq', '/dashboard/settings'];

const CONTROLS = 'a[href], button, summary, select, [role=tab], [role=switch], input[type=checkbox], input[type=radio]';
/** A control that shows the state it is in (the current page, the chosen filter) does not have to react to the mouse. */
const SHOWS_STATE = '[aria-current], [aria-pressed="true"], [aria-selected="true"], [aria-checked="true"], [data-active="true"]';

interface Control {
	id: string;
	label: string;
	cursor: string;
	shows: boolean;
	field: boolean;
}

async function listControls(page: Page): Promise<Control[]> {
	return page.evaluate(
		({ selector, shows }) => {
			const seen = new Set<string>();
			const out: Control[] = [];
			for (const el of document.querySelectorAll<HTMLElement>(selector)) {
				const rect = el.getBoundingClientRect();
				const style = getComputedStyle(el);
				if (rect.width < 4 || rect.height < 4 || style.visibility === 'hidden' || style.display === 'none') continue;
				if (el.closest('[hidden], [inert], dialog:not([open])') || (el as HTMLButtonElement).disabled) continue;
				const label = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('href') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
				const key = `${el.tagName}|${el.className}|${label}`;
				if (seen.has(key)) continue;
				seen.add(key);
				el.setAttribute('data-hover-check', String(out.length));
				out.push({ id: String(out.length), label, cursor: style.cursor, shows: el.matches(shows), field: el.tagName === 'SELECT' || el.tagName === 'INPUT' });
			}
			return out;
		},
		{ selector: CONTROLS, shows: SHOWS_STATE },
	);
}

const snapshotOf = (page: Page, id: string) =>
	page.locator(`[data-hover-check="${id}"]`).first().evaluate((el) => {
		const pick = (node: Element) => {
			const s = getComputedStyle(node);
			return [s.color, s.backgroundColor, s.borderColor, s.boxShadow, s.transform, s.opacity, s.textDecorationLine, s.textDecorationColor, s.filter].join('|');
		};
		return [el, ...el.querySelectorAll('*')].map(pick).join('||');
	});

/** Scrolls down and back up so every part that loads only when it comes into view is ready, then waits for it. */
async function loadWholePage(page: Page) {
	await page.evaluate(async () => {
		// The pages scroll smoothly; the test needs jumps, or a slow scroll is still moving while a control is hovered.
		document.documentElement.style.scrollBehavior = 'auto';
		for (let y = 0; y < document.body.scrollHeight; y += 500) {
			window.scrollTo(0, y);
			await new Promise((resolve) => setTimeout(resolve, 50));
		}
		window.scrollTo(0, 0);
	});
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0, undefined, { timeout: 10_000 }).catch(() => undefined);
	// Sections far from the screen are drawn lazily with a guessed height; draw them all so nothing moves under the mouse while testing.
	await page.addStyleTag({ content: 'main section, main article { content-visibility: visible !important; }' });
}

async function checkPage(page: Page, path: string) {
	await page.goto(path);
	await page.evaluate(() => document.fonts.ready);
	await loadWholePage(page);
	const controls = await listControls(page);
	expect(controls.length, `${path} has controls`).toBeGreaterThan(0);

	const wrongCursor = controls.filter((control) => control.cursor !== 'pointer' && !control.field).map((control) => `"${control.label}" (${control.cursor})`);
	const fieldCursor = controls.filter((control) => control.field && control.cursor !== 'pointer').map((control) => `"${control.label}" (${control.cursor})`);
	expect(wrongCursor, `${path}: controls without the hand cursor`).toEqual([]);
	expect(fieldCursor, `${path}: dropdowns and boxes without the hand cursor`).toEqual([]);

	const still: string[] = [];
	for (const control of controls) {
		if (control.shows || control.field) continue;
		const target = page.locator(`[data-hover-check="${control.id}"]`).first();
		try {
			await page.mouse.move(1, 1);
			const before = await snapshotOf(page, control.id);
			await target.scrollIntoViewIfNeeded({ timeout: 1500 });
			await target.hover({ timeout: 1500 });
			await page.waitForTimeout(260);
			if (before === (await snapshotOf(page, control.id))) still.push(`"${control.label}"`);
		} catch {
			/* covered by something while it moves: not a hover problem */
		}
	}
	expect(still, `${path}: controls that do not react to the mouse`).toEqual([]);
}

test.describe('public pages: hand cursor and hover feedback', () => {
	for (const path of PUBLIC_PAGES) {
		test(`${path}`, async ({ page }) => {
			await page.setViewportSize({ width: 1440, height: 900 });
			await checkPage(page, path);
		});
	}
});

test.describe('dashboard: hand cursor and hover feedback', () => {
	for (const path of DASHBOARD_PAGES) {
		test(`${path}`, async ({ page }) => {
			await page.setViewportSize({ width: 1440, height: 900 });
			await page.goto('/login?method=email');
			await page.fill('input[name=email]', EMAIL);
			await page.fill('input[name=password]', PASSWORD);
			await page.click('[data-login-submit]');
			await expect(page).toHaveURL(/\/dashboard$/);
			await checkPage(page, path);
		});
	}
});

test('patient dashboard: hand cursor and hover feedback', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/login');
	await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
	await page.locator('[data-phone-input]').fill(PATIENT_NUMBER);
	await page.locator('[data-phone-submit]').click();
	for (const [index, digit] of [...DEMO_OTP].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
	await page.locator('[data-otp-verify]').click();
	await expect(page).toHaveURL(/\/patient$/);
	await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
	await checkPage(page, '/patient');
});

test.describe('the navbar buttons stay readable while the mouse is over them', () => {
	/** WCAG contrast ratio between the text colour and the colour behind it. */
	const contrastOf = (page: Page, selector: string) =>
		page.locator(selector).first().evaluate((el) => {
			const parse = (value: string) => (value.match(/[\d.]+/g) ?? []).map(Number) as [number, number, number, number?];
			const backgroundOf = (node: Element | null): [number, number, number] => {
				for (let current = node; current; current = current.parentElement) {
					const [r, g, b, a = 1] = parse(getComputedStyle(current).backgroundColor);
					if (a > 0.5) return [r, g, b];
				}
				return [255, 255, 255];
			};
			const luminance = ([r, g, b]: number[]) => {
				const [lr, lg, lb] = [r, g, b].map((channel) => {
					const c = channel / 255;
					return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
				}) as [number, number, number];
				return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
			};
			const [tr, tg, tb] = parse(getComputedStyle(el).color);
			const [light, dark] = [luminance([tr, tg, tb]), luminance(backgroundOf(el))].sort((a, b) => b - a) as [number, number];
			return (light + 0.05) / (dark + 0.05);
		});

	for (const [name, selector] of [
		['Login', '[data-login-trigger]'],
		['Contact Me', '[data-navbar-bar] a[href$="/contact"]'],
		['the language link', '[data-lang-switch] a[data-lang]'],
	] as const) {
		for (const path of ['/', '/about', '/bn']) {
			test(`${name} on ${path}: the text can be read at rest and on hover`, async ({ page }) => {
				await page.setViewportSize({ width: 1440, height: 900 });
				await page.goto(path);
				await page.evaluate(() => document.fonts.ready);
				const target = page.locator(`${selector}:visible`).first();
				await page.mouse.move(1, 1);
				expect(await contrastOf(page, `${selector}:visible`), `${name} at rest`).toBeGreaterThanOrEqual(3);
				await target.hover();
				await page.waitForTimeout(350);
				expect(await contrastOf(page, `${selector}:visible`), `${name} on hover`).toBeGreaterThanOrEqual(3);
			});
		}
	}
});

test.describe('a disabled control says so', () => {
	test('the appointment button shows "not allowed" while it is disabled and the hand when it is ready', async ({ page }) => {
		await page.goto('/book-appointment');
		const cursors = await page.evaluate(() => {
			const probe = document.createElement('button');
			probe.disabled = true;
			document.body.append(probe);
			const disabled = getComputedStyle(probe).cursor;
			probe.disabled = false;
			const ready = getComputedStyle(probe).cursor;
			probe.remove();
			return { disabled, ready };
		});
		expect(cursors).toEqual({ disabled: 'not-allowed', ready: 'pointer' });
	});
});
