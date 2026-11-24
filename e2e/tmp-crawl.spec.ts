import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

/** Temporary: opens every public page and looks for anything broken. Not part of the project. */
test.describe.configure({ mode: 'serial' });
test.setTimeout(600_000);

async function pages(request: import('@playwright/test').APIRequestContext): Promise<string[]> {
	const xml = await (await request.get('/sitemap.xml')).text();
	const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);
	const set = new Set<string>(['/', '/login', '/patient', '/staff', ...urls]);
	for (const u of [...set]) if (!u.startsWith('/bn')) set.add(u === '/' ? '/bn' : `/bn${u}`);
	return [...set];
}

for (const [label, viewport] of [['phone 375', { width: 375, height: 800 }], ['desktop 1440', { width: 1440, height: 900 }]] as const) {
	test(`every public page, ${label}: no broken image, no 404, no console error, no sideways scroll`, async ({ browser, request }) => {
		const list = await pages(request);
		const problems: string[] = [];
		let imagesChecked = 0;
		let smallerCopies = 0;
		const ctx = await browser.newContext({ viewport, deviceScaleFactor: label.startsWith('phone') ? 2 : 1, isMobile: label.startsWith('phone') });
		for (const path of list) {
			const page = await ctx.newPage();
			const bad: string[] = [];
			page.on('response', (r) => {
				if (r.status() >= 400) bad.push(`${r.status()} ${new URL(r.url()).pathname}`);
			});
			page.on('console', (m) => {
				if (m.type() === 'error') bad.push(`console: ${m.text().slice(0, 120)}`);
			});
			page.on('pageerror', (e) => bad.push(`pageerror: ${e.message.slice(0, 120)}`));
			const res = await page.goto(path, { waitUntil: 'load' }).catch((e) => (bad.push(`goto: ${String(e).slice(0, 80)}`), null));
			if (res && res.status() >= 400 && path !== '/staff') bad.push(`page status ${res.status()}`);
			await page.evaluate(async () => {
				for (let y = 0; y < document.body.scrollHeight; y += 600) {
					window.scrollTo(0, y);
					await new Promise((r) => setTimeout(r, 90));
				}
				window.scrollTo(0, 0);
			});
			await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15000 }).catch(() => {});
			await page.waitForTimeout(300);
			const info = await page.evaluate(() => {
				const imgs = [...document.images].filter((i) => i.getBoundingClientRect().width > 0 || i.loading !== 'lazy');
				return {
					broken: imgs.filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc.replace(location.origin, '')),
					total: imgs.length,
					small: imgs.filter((i) => i.currentSrc.includes('/_r/')).length,
					overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
				};
			});
			imagesChecked += info.total;
			smallerCopies += info.small;
			for (const b of info.broken) bad.push(`BROKEN IMAGE ${b}`);
			if (info.overflow > 1) bad.push(`sideways scroll ${info.overflow}px`);
			if (bad.length) problems.push(`${path}: ${[...new Set(bad)].join(' | ')}`);
			await page.close();
		}
		await ctx.close();
		console.log(`${label}: ${list.length} pages, ${imagesChecked} images checked, ${smallerCopies} use a smaller copy, problems: ${problems.length}`);
		for (const p of problems) console.log('  PROBLEM ' + p);
		expect(problems).toEqual([]);
	});
}

test('every smaller copy in the manifest exists and is a real, readable image', async ({ request }) => {
	const manifest = JSON.parse(readFileSync('public/assets/_r/manifest.json', 'utf8')) as Record<string, { width: number; sizes: number[] }>;
	const missing: string[] = [];
	let count = 0;
	for (const [name, entry] of Object.entries(manifest)) {
		for (const url of [`/assets/${name}.webp`, ...entry.sizes.map((w) => `/assets/_r/${name}-${w}.webp`)]) {
			count += 1;
			const r = await request.get(url);
			if (r.status() !== 200 || !(r.headers()['content-type'] ?? '').includes('image/webp') || (await r.body()).length < 500) missing.push(url);
		}
	}
	console.log(`${count} image files (originals + copies) checked, missing or broken: ${missing.length}`);
	expect(missing).toEqual([]);
});
