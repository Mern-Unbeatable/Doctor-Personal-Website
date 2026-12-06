import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { PATHS } from './api';

function sources(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const full = path.join(dir, name);
		if (statSync(full).isDirectory()) return sources(full);
		return /\.(ts|svelte|astro)$/.test(name) && !/\.test\.ts$/.test(name) ? [full] : [];
	});
}

const files = sources(path.join(process.cwd(), 'src')).map((file) => ({ file: path.relative(process.cwd(), file).replaceAll('\\', '/'), text: readFileSync(file, 'utf8') }));

describe('the API is controlled from one place', () => {
	test('every address is an /api address', () => {
		const all = [...Object.values(PATHS.site), ...Object.values(PATHS.backend)].filter((value) => typeof value === 'string') as string[];
		for (const address of all) expect(address).toMatch(/^\/api\//);
		expect(PATHS.site.item('appointments', 'a b')).toBe('/api/admin/appointments/a%20b');
	});

	test('only src/lib/api talks to axios', () => {
		const outside = files.filter(({ file, text }) => !file.startsWith('src/lib/api/') && /from 'axios'/.test(text)).map(({ file }) => file);
		expect(outside).toEqual([]);
	});

	test('the pages and components never call fetch themselves', () => {
		// The one allowed use is the server asking the backend who a token belongs to (Node, not the browser).
		const callers = files.filter(({ text }) => /(^|[^.\w])fetch\(/m.test(text)).map(({ file }) => file);
		expect(callers).toEqual(['src/lib/auth/backend-server.ts']);
	});

	test('the screens do not write /api addresses of their own', () => {
		const wrote = files
			.filter(({ file }) => /^src\/(components|scripts)\//.test(file) && /['"`]\/api\//.test(readFileSync(file, 'utf8')))
			.map(({ file }) => file);
		expect(wrote).toEqual([]);
	});
});
