import { mkdtemp, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { readSavedCollection } from './collections';
import { dataDir, uploadDir } from './paths';
import { isSafeUploadName } from './uploads';

let dir = '';
const dirs: string[] = [];

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'dr-runtime-'));
	dirs.push(dir);
	vi.stubEnv('CONTENT_DATA_DIR', dir);
});

afterAll(async () => {
	vi.unstubAllEnvs();
	await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true })));
});

describe('readSavedCollection (the website reads saved content at request time)', () => {
	test('is undefined until a file has been saved', () => {
		expect(readSavedCollection('case-studies')).toBeUndefined();
	});

	test('returns what the dashboard saved', async () => {
		await writeFile(path.join(dir, 'case-studies.json'), JSON.stringify([{ id: 'a', title: 'Q?', url: 'A.' }]));
		expect(readSavedCollection('case-studies')).toEqual([{ id: 'a', title: 'Q?', url: 'A.' }]);
	});

	test('picks up a newer save without restarting the server', async () => {
		const file = path.join(dir, 'case-studies.json');
		await writeFile(file, '[1]');
		expect(readSavedCollection('case-studies')).toEqual([1]);
		await writeFile(file, '[1,2]');
		const later = new Date(Date.now() + 5000);
		await utimes(file, later, later);
		expect(readSavedCollection('case-studies')).toEqual([1, 2]);
	});

	test('a damaged file falls back to the built-in content instead of crashing the page', async () => {
		await writeFile(path.join(dir, 'case-studies.json'), '{ not json');
		expect(readSavedCollection('case-studies')).toBeUndefined();
	});

	test('never serves private records or unknown names, even if such a file exists', async () => {
		await writeFile(path.join(dir, 'appointments.json'), '[{"patient":"secret"}]');
		await writeFile(path.join(dir, 'patients.json'), '[{"name":"secret"}]');
		await writeFile(path.join(dir, 'x.json'), '[1]');
		expect(readSavedCollection('appointments')).toBeUndefined();
		expect(readSavedCollection('patients')).toBeUndefined();
		expect(readSavedCollection('x')).toBeUndefined();
		expect(readSavedCollection('../appointments')).toBeUndefined();
	});
});

describe('storage folders', () => {
	test('can be moved to a persistent volume with environment variables', () => {
		vi.stubEnv('CONTENT_DATA_DIR', '/app/data');
		vi.stubEnv('UPLOAD_DIR', '/app/data/uploads');
		expect(dataDir()).toBe('/app/data');
		expect(uploadDir()).toBe('/app/data/uploads');
	});

	test('default to ./data and ./public/assets/uploads on a developer machine', () => {
		vi.stubEnv('CONTENT_DATA_DIR', '');
		vi.stubEnv('UPLOAD_DIR', '');
		expect(dataDir()).toBe(path.join(process.cwd(), 'data'));
		expect(uploadDir()).toBe(path.join(process.cwd(), 'public', 'assets', 'uploads'));
	});
});

describe('isSafeUploadName (only files the dashboard created can be served)', () => {
	test('accepts generated names', () => {
		expect(isSafeUploadName('tiny-photo-1j5t8u.webp')).toBe(true);
		expect(isSafeUploadName('a1.webp')).toBe(true);
	});

	test('rejects traversal, other extensions, hidden files and odd characters', () => {
		for (const bad of ['../secret.webp', '..%2fsecret.webp', 'a/b.webp', 'a\\b.webp', 'photo.png', 'photo.webp.exe', '.hidden.webp', '', 'UPPER.webp', 'a b.webp', `${'a'.repeat(120)}.webp`]) {
			expect(isSafeUploadName(bad), bad).toBe(false);
		}
	});
});
