import { expect, test, type Page } from '@playwright/test';

const BANGLA = /[ঀ-৲৴-৿]/;

const PAGES = [
	['/bn', 'ডা. টমাস | মেডিসিন বিশেষজ্ঞ'],
	['/bn/about', 'পরিচিতি | ডা. টমাস'],
	['/bn/blog', 'ব্লগ | ডা. টমাস'],
	['/bn/services', 'সেবাসমূহ | ডা. টমাস'],
	['/bn/faq', 'সচরাচর জিজ্ঞাসা | ডা. টমাস'],
	['/bn/contact', 'যোগাযোগ | ডা. টমাস'],
	['/bn/book-appointment', 'স্বাস্থ্য পরীক্ষার সময় নিন | ডা. টমাস'],
	['/bn/case-study', 'কেস স্টাডি | ডা. টমাস'],
	['/bn/areas-of-expertise', 'বিশেষজ্ঞতার ক্ষেত্র | ডা. টমাস'],
	['/bn/privacy', 'গোপনীয়তা নীতি | ডা. টমাস'],
	['/bn/terms', 'শর্তাবলি | ডা. টমাস'],
] as const;

async function english(page: Page): Promise<string[]> {
	return page.evaluate(() => {
		const out: string[] = [];
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		while (walker.nextNode()) {
			const node = walker.currentNode;
			const parent = node.parentElement;
			if (!parent || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE'].includes(parent.tagName)) continue;
			const text = (node.textContent ?? '').trim();
			if (/[A-Za-z]{3,}/.test(text) && !/[ঀ-৲৴-৿]/.test(text)) out.push(text);
		}
		return out.filter((t) => !/^MBBS, FCPS \(Medicine\)$|@|^Website$/.test(t));
	});
}

test.describe('Bangla website', () => {
	for (const [path, title] of PAGES) {
		test(`${path} is Bangla: language, title, one heading, no sideways scroll`, async ({ page }) => {
			for (const width of [1440, 390]) {
				await page.setViewportSize({ width, height: 900 });
				const response = await page.goto(path);
				expect(response?.status()).toBe(200);
				await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
				await expect(page).toHaveTitle(title);
				await expect(page.locator('main h1').first()).toHaveText(BANGLA);
				const sideways = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
				expect(sideways, `${path} at ${width}px`).toBe(false);
			}
		});
	}

	test('the pages that are fully translated show no English text', async ({ page }) => {
		for (const path of ['/bn', '/bn/about', '/bn/blog', '/bn/services', '/bn/faq', '/bn/contact', '/bn/book-appointment', '/bn/case-study', '/bn/areas-of-expertise']) {
			await page.goto(path);
			expect(await english(page), path).toEqual([]);
		}
	});

	test('a missing Bangla detail page shows the Bangla 404, not the English one', async ({ page }) => {
		for (const path of ['/bn/blog/no-such-post', '/bn/services/no-such-service', '/bn/case-study/no-such-study', '/bn/areas-of-expertise/no-such-area', '/bn/no-such-page']) {
			const response = await page.goto(path);
			expect(response?.status(), path).toBe(404);
			await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
			expect(await english(page), path).toEqual([]);
		}
	});

	test('the login page has no English in Bangla: phone, email form and country list', async ({ page }) => {
		for (const path of ['/login?lang=bn', '/login?method=email&lang=bn']) {
			await page.goto(path);
			await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
			expect(await english(page), path).toEqual([]);
			const attributes = await page.evaluate(() => [...document.querySelectorAll('[placeholder], img[alt]')].map((el) => el.getAttribute('placeholder') ?? el.getAttribute('alt') ?? ''));
			expect(attributes.filter((text) => /[A-Za-z]{3,}/.test(text) && !/@/.test(text)), path).toEqual([]);
		}
	});

	test('a wrong email on the Bangla login page is answered in Bangla', async ({ page }) => {
		await page.goto('/login?method=email&lang=bn');
		await page.fill('input[name="email"]', 'nobody@example.com');
		await page.fill('input[name="password"]', 'wrong-password');
		await page.click('[data-login-submit]');
		await expect(page.locator('[data-login-error]')).toHaveText(/[ঀ-৲৴-৿]/);
		await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
	});

	test('the patient dashboard in Bangla has no English in any tab, including the sample data and the error messages', async ({ page }) => {
		await page.goto('/login?lang=bn');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await page.locator('[data-phone-input]').fill('01680092067');
		await page.locator('[data-phone-submit]').click();
		for (const [index, digit] of [...'123456'].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
		await page.locator('[data-otp-verify]').click();
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		await expect(page).toHaveURL(/\/bn\/patient$/);
		for (const id of ['overview', 'documents', 'notifications', 'messages']) {
			await page.locator(`[data-portal-nav="${id}"]`).click();
			expect(await english(page), id).toEqual([]);
		}
		await page.locator('[data-portal-nav="documents"]').click();
		await page.locator('[data-upload-input]').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
		expect(await english(page), 'a refused file').toEqual([]);
		const labels = await page.evaluate(() => [...document.querySelectorAll('[aria-label],[title]')].flatMap((el) => [el.getAttribute('aria-label'), el.getAttribute('title')]).filter((text): text is string => !!text && /[A-Za-z]{3,}/.test(text)));
		expect(labels.filter((text) => !/^(English|Facebook|Instagram|LinkedIn|YouTube)$/.test(text))).toEqual([]);
	});

	test('the Bangla portal keeps the sample data in English storage, so switching back shows English', async ({ page }) => {
		await page.goto('/login?lang=bn');
		await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
		await page.locator('[data-phone-input]').fill('01680092067');
		await page.locator('[data-phone-submit]').click();
		for (const [index, digit] of [...'123456'].entries()) await page.locator('[data-otp-input]').nth(index).fill(digit);
		await page.locator('[data-otp-verify]').click();
		await expect(page.locator('[data-mock-dashboard="patient"]')).toBeVisible();
		await page.locator('[data-portal-nav="documents"]').click();
		await expect(page.locator('[data-portal-main]')).not.toContainText('Prescription, October visit');
		await page.goto('/patient');
		await page.locator('[data-portal-nav="documents"]').click();
		await expect(page.locator('[data-portal-main]')).toContainText('Prescription, October visit');
	});

	test('the navigation bar fits at every phone and tablet width, in both languages', async ({ page }) => {
		for (const path of ['/', '/bn', '/bn/about']) {
			await page.goto(path);
			// Text sizes depend on the web fonts, so measure once they have loaded.
			await page.evaluate(() => document.fonts.ready);
			for (const width of [320, 360, 375, 390, 425, 440, 460, 480, 600, 768, 1020]) {
				await page.setViewportSize({ width, height: 800 });
				const result = await page.evaluate(() => {
					const bar = document.querySelector('[data-navbar-bar]')!.getBoundingClientRect();
					const parts = [...document.querySelectorAll('[data-navbar-bar] a, [data-navbar-bar] button, [data-lang-switch]')].filter((el) => (el as HTMLElement).offsetParent !== null);
					const outside = parts.filter((el) => {
						const r = el.getBoundingClientRect();
						return r.right > bar.right - 8 || r.left < bar.left + 8;
					}).map((el) => el.textContent?.trim().slice(0, 12));
					return { outside, sideways: document.documentElement.scrollWidth > innerWidth };
				});
				expect(result.outside, `${path} at ${width}px`).toEqual([]);
				expect(result.sideways, `${path} at ${width}px`).toBe(false);
			}
		}
	});

	test('the menu links stay exactly in the middle of the bar from laptop width, in both languages, with the switch at the right end', async ({ page }) => {
		for (const path of ['/about', '/bn/about', '/', '/bn']) {
			await page.goto(path);
			// Text sizes depend on the web fonts, so measure once they have loaded.
			await page.evaluate(() => document.fonts.ready);
			for (const width of [1920, 1440, 1280, 1020]) {
				await page.setViewportSize({ width, height: 800 });
				const r = await page.evaluate(() => {
					const bar = document.querySelector('[data-navbar-bar]')!.getBoundingClientRect();
					const links = [...document.querySelectorAll('nav[aria-label] [data-navbar-link]')].filter((e) => (e as HTMLElement).offsetParent).map((e) => e.getBoundingClientRect());
					const left = Math.min(...links.map((l) => l.left));
					const right = Math.max(...links.map((l) => l.right));
					const switcher = document.querySelector('[data-lang-switch]')!.getBoundingClientRect();
					const contact = document.querySelector('[data-navbar-bar] a[href$="/contact"]')!.getBoundingClientRect();
					const brand = document.querySelector('[data-navbar-brand]')!.getBoundingClientRect();
					return {
						offCentre: Math.abs((left + right) / 2 - (bar.left + bar.right) / 2),
						gapToSwitch: switcher.left - right,
						gapToBrand: left - brand.right,
						switchBeforeContact: switcher.right <= contact.left,
						contactAtEnd: bar.right - contact.right,
					};
				});
				const label = path + ' at ' + width + 'px';
				expect(r.offCentre, label + ': links centred').toBeLessThanOrEqual(1.5);
				expect(r.gapToSwitch, label + ': links clear of the switch').toBeGreaterThanOrEqual(24);
				expect(r.gapToBrand, label + ': links clear of the name').toBeGreaterThanOrEqual(8);
				expect(r.switchBeforeContact, label).toBe(true);
				expect(r.contactAtEnd, label + ': Contact keeps its edge').toBeGreaterThanOrEqual(11);
			}
		}
	});

	test('on a tablet the links, the switch and Contact fit side by side without touching', async ({ page }) => {
		for (const path of ['/about', '/bn/about']) {
			await page.setViewportSize({ width: 768, height: 800 });
			await page.goto(path);
			const gap = await page.evaluate(() => {
				const links = [...document.querySelectorAll('nav[aria-label] [data-navbar-link]')].filter((e) => (e as HTMLElement).offsetParent).map((e) => e.getBoundingClientRect());
				const right = Math.max(...links.map((l) => l.right));
				return document.querySelector('[data-lang-switch]')!.getBoundingClientRect().left - right;
			});
			expect(gap, path).toBeGreaterThanOrEqual(8);
		}
	});

	test('a page that does not exist is a Bangla 404', async ({ page }) => {
		const response = await page.goto('/bn/no-such-page');
		expect(response?.status()).toBe(404);
		await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
		await expect(page).toHaveTitle('পাতাটি পাওয়া যায়নি | ডা. টমাস');
	});

	test('every link inside the Bangla pages stays in Bangla', async ({ page }) => {
		for (const path of ['/bn', '/bn/about', '/bn/blog', '/bn/faq', '/bn/contact']) {
			await page.goto(path);
			const hrefs = await page.$$eval('main a[href^="/"], footer a[href^="/"], header a[href^="/"]', (links) =>
				links
					.filter((a) => !a.hasAttribute('data-lang') && !(a as HTMLAnchorElement).getAttribute('href')!.startsWith('/assets'))
					.map((a) => a.getAttribute('href')!),
			);
			expect(hrefs.length, path).toBeGreaterThan(3);
			for (const href of hrefs) {
				if (href.startsWith('#') || href === '/login?lang=bn') continue;
				expect(href.startsWith('/bn'), `${path} -> ${href}`).toBe(true);
			}
		}
	});

	test('a Bangla blog post is fully Bangla: title, headings and body, with no "still English" notice', async ({ page }) => {
		await page.goto('/bn/blog/understanding-diabetes-early-signs-and-prevention');
		await expect(page.locator('main h1')).toHaveText('ডায়াবেটিস বোঝা: প্রাথমিক লক্ষণ ও প্রতিরোধ');
		await expect(page.getByText('ডায়াবেটিস কী?').first()).toBeVisible();
		await expect(page.locator('[data-untranslated-notice]')).toHaveCount(0);
		await expect(page.getByRole('link', { name: 'ব্লগে ফিরে যান' })).toHaveAttribute('href', '/bn/blog');

		await page.goto('/blog/understanding-diabetes-early-signs-and-prevention');
		await expect(page.locator('[data-untranslated-notice]')).toHaveCount(0);
		await expect(page.getByRole('link', { name: 'Back to Blog' })).toHaveAttribute('href', '/blog');
	});

	test('every Bangla detail page, the privacy page and the terms page have no English sentence and no notice', async ({ page }) => {
		const lists = ['/bn/blog', '/bn/services', '/bn/areas-of-expertise', '/bn/case-study'];
		const detail: string[] = [];
		for (const list of lists) {
			await page.goto(list);
			const hrefs = await page.$$eval(`main a[href^="${list}/"]`, (links) => links.map((a) => a.getAttribute('href')!));
			detail.push(...new Set(hrefs));
		}
		// 6 blog posts, 6 case studies, 6 services, 6 areas of expertise
		expect(detail.length).toBeGreaterThanOrEqual(24);

		for (const path of [...detail, '/bn/privacy', '/bn/terms']) {
			await page.goto(path);
			await expect(page.locator('[data-untranslated-notice]'), path).toHaveCount(0);
			const text = await page.locator('#main').innerText();
			// four or more English words in a row would be an English sentence
			const english = text.match(/[A-Za-z]{3,}(?:[ \t]+[A-Za-z]{2,}){3,}/g) ?? [];
			expect(english, `${path} still has English text`).toEqual([]);
			expect(text.length, path).toBeGreaterThan(600);
		}
	});

	test('the long Bangla pages do not scroll sideways at any width', async ({ page }) => {
		// It opens about twenty pages at six widths each, so it needs more than the usual 30 seconds when the machine is busy.
		test.setTimeout(120_000);
		const paths = ['/bn/privacy', '/bn/terms'];
		for (const list of ['/bn/blog', '/bn/services', '/bn/areas-of-expertise', '/bn/case-study']) {
			await page.goto(list);
			// the first and the last page of each kind
			const hrefs = [...new Set(await page.$$eval(`main a[href^="${list}/"]`, (links) => links.map((a) => a.getAttribute('href')!)))];
			paths.push(hrefs[0]!, hrefs[hrefs.length - 1]!);
		}
		for (const width of [1440, 1024, 768, 425, 375, 320]) {
			await page.setViewportSize({ width, height: 900 });
			for (const path of paths) {
				const response = await page.goto(path);
				expect(response?.status(), path).toBe(200);
				await page.evaluate(() => document.fonts.ready);
				const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
				expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
			}
		}
	});

	test('the blog list links to Bangla posts, and the "Show More" button speaks Bangla', async ({ page }) => {
		await page.goto('/bn/blog');
		await expect(page.locator('a[data-blog-card], [data-blog-card] a').first()).toHaveAttribute('href', /^\/bn\/blog\//);
		await expect(page.locator('[data-blog-show-more]')).toHaveText(/আরও দেখুন/);
	});
});

test.describe('language switch', () => {
	test('English to Bangla and back keeps you on the same page', async ({ page }) => {
		await page.goto('/about');
		await expect(page.locator('[data-lang-switch] [aria-current="true"]')).toHaveText('EN');
		// The switch remembers the language in a cookie when it is clicked, so wait until the page's script is ready.
		await expect(page.locator('html')).toHaveAttribute('data-nav-ready', '');
		await page.locator('[data-lang-switch] a[hreflang="bn"]').click();
		await expect(page).toHaveURL(/\/bn\/about$/);
		await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
		await expect(page.locator('[data-lang-switch] [aria-current="true"]')).toHaveText('বাং');
		await expect(page.locator('html')).toHaveAttribute('data-nav-ready', '');

		await page.locator('[data-lang-switch] a[hreflang="en"]').click();
		await expect(page).toHaveURL(/localhost:4321\/about$/);
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	});

	test('on a phone the switch sits in the bar and works', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 800 });
		await page.goto('/');
		const switcher = page.locator('[data-lang-switch]');
		await expect(switcher).toBeVisible();
		const box = (await switcher.boundingBox())!;
		expect(box.x + box.width).toBeLessThanOrEqual(375);
		await switcher.locator('a[hreflang="bn"]').click();
		await expect(page).toHaveURL(/\/bn$/);
		await expect(page.locator('main h1')).toHaveText(/ডা\. টমাস/);
	});

	test('the same section is highlighted in the menu in both languages', async ({ page }) => {
		for (const path of ['/blog', '/bn/blog']) {
			await page.goto(path);
			await expect(page.locator('[data-navbar-link][aria-current="page"]').first()).toBeVisible();
		}
	});

	test('search engines are told about both languages', async ({ page }) => {
		await page.goto('/faq');
		await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', /\/faq$/);
		await expect(page.locator('link[rel="alternate"][hreflang="bn"]')).toHaveAttribute('href', /\/bn\/faq$/);
		await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', /\/faq$/);
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/faq$/);
		await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'en_US');

		await page.goto('/bn/faq');
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/bn\/faq$/);
		await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', /\/faq$/);
		await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'bn_BD');
	});

	test('the sitemap lists both languages', async ({ request }) => {
		const xml = await (await request.get('/sitemap.xml')).text();
		expect(xml).toContain('/bn/about</loc>');
		expect(xml).toContain('hreflang="bn"');
	});
});

test.describe('booking form in Bangla', () => {
	test('the country list of the phone number is in Bangla', async ({ page }) => {
		await page.goto('/bn/contact');
		const form = page.locator('form[action^="mailto:"]');
		await form.scrollIntoViewIfNeeded();
		await expect(page.locator('astro-island[component-url*="AppointmentForm"]:not([ssr])')).toHaveCount(1);
		const names = await form.locator('[data-phone-country] option [data-cc-name]').evaluateAll((nodes) => nodes.map((node) => node.textContent ?? ''));
		expect(names.length).toBeGreaterThan(5);
		for (const name of names) expect(name).toMatch(BANGLA);
		expect(names[0]).toBe('বাংলাদেশ');
	});

	test('the Bangla contact form asks for the phone number in Bangla and saves it', async ({ page }) => {
		let saved: Record<string, string> | undefined;
		await page.route('**/api/appointments', async (route) => {
			saved = route.request().postDataJSON();
			await route.fulfill({ status: 201, contentType: 'application/json', body: '{"id":"apt-test"}' });
		});
		await page.goto('/bn/contact');
		const form = page.locator('form[action^="mailto:"]');
		await form.scrollIntoViewIfNeeded();
		await expect(page.locator('astro-island[component-url*="AppointmentForm"]:not([ssr])')).toHaveCount(1);
		await expect(form.getByPlaceholder('ফোন নম্বর')).toBeVisible();
		await form.getByRole('button', { name: /অ্যাপয়েন্টমেন্ট নিন/ }).click();
		await expect(form.getByText('অনুগ্রহ করে আপনার ফোন নম্বর লিখুন।')).toBeVisible();
		await form.getByPlaceholder('ফোন নম্বর').fill('12345');
		await form.getByRole('button', { name: /অ্যাপয়েন্টমেন্ট নিন/ }).click();
		await expect(form.getByText('অনুগ্রহ করে সঠিক ফোন নম্বর লিখুন।')).toBeVisible();
		await form.getByPlaceholder('নাম').fill('রহিম');
		await form.getByPlaceholder('ইমেইল').fill('rahim@example.com');
		await form.getByPlaceholder('ফোন নম্বর').fill('০১৭১২৩৪৫৬৭৮'.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))));
		await form.locator('select[name="service"]').selectOption({ index: 1 });
		await form.getByRole('button', { name: /অ্যাপয়েন্টমেন্ট নিন/ }).click();
		await expect(form.locator('[data-form-result="saved"]')).toBeVisible();
		expect(saved?.phone).toBe('+880 1712345678');
	});

	test('labels, errors and the service list are Bangla, but the saved service name stays English', async ({ page }) => {
		let saved: Record<string, string> | undefined;
		await page.route('**/api/appointments', async (route) => {
			saved = route.request().postDataJSON();
			await route.fulfill({ status: 201, contentType: 'application/json', body: '{"id":"apt-test"}' });
		});
		await page.goto('/bn/book-appointment');
		const form = page.locator('form[action^="mailto:"]');
		await form.scrollIntoViewIfNeeded();
		await expect(page.locator('astro-island[component-url*="AppointmentForm"]:not([ssr])')).toHaveCount(1);

		await expect(form.getByPlaceholder('নাম')).toBeVisible();
		await expect(form.getByRole('button', { name: /অ্যাপয়েন্টমেন্ট নিন/ })).toBeVisible();

		await form.getByRole('button', { name: /অ্যাপয়েন্টমেন্ট নিন/ }).click();
		await expect(form.getByText('অনুগ্রহ করে আপনার নাম লিখুন।')).toBeVisible();
		await expect(form.getByText('অনুগ্রহ করে একটি সেবা বেছে নিন।')).toBeVisible();

		const options = await form.locator('select[name="service"] option').allInnerTexts();
		expect(options.slice(1).every((label) => BANGLA.test(label))).toBe(true);

		await form.getByPlaceholder('নাম').fill('রহিম উদ্দিন');
		await form.getByPlaceholder('ইমেইল').fill('rahim@example.com');
		await form.locator('select[name="service"]').selectOption({ index: 1 });
		// the booking steps: chamber, date and time
		await form.locator('[data-booking-chamber]').selectOption({ index: 1 });
		await form.locator('[data-booking-open]').click();
		await form.locator('[data-booking-date]').selectOption({ index: 1 });
		await form.locator('[data-booking-slot]').first().click();
		await form.locator('[data-booking-confirm]').click();
		await form.getByRole('button', { name: /অ্যাপয়েন্টমেন্ট নিন/ }).click();
		await expect(form.getByRole('status')).toContainText('ধন্যবাদ');
		expect(saved?.service).toBe('General Medicine Consultation');
		expect(saved?.name).toBe('রহিম উদ্দিন');
	});
});
