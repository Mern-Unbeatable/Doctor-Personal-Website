import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { SITE_BRAND } from './nav';

const OLD_NAME = 'Kamrul';

function sourceFiles(dir: string, out: string[] = []): string[] {
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) sourceFiles(path, out);
		else if (/\.(ts|astro|svelte)$/.test(name) && !name.endsWith('brand.test.ts')) out.push(path);
	}
	return out;
}

describe('site brand name', () => {
	test('the brand is Dr. Thomas', () => {
		expect(SITE_BRAND).toBe('Dr. Thomas');
	});

	test('no page, component or content file still shows the old name', () => {
		const offenders = sourceFiles('src').filter((file) => readFileSync(file, 'utf8').includes(OLD_NAME));
		expect(offenders).toEqual([]);
	});
});
