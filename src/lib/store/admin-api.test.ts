import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { stubBackendChambers } from '../chambers/test-support';
import {
	createRecord,
	createWebsiteAppointment,
	deleteRecord,
	listRecords,
	moveRecord,
	saveClinicSettings,
	updateRecord,
} from './admin-api';
import { readFresh } from './server';

let dir = '';
const dirs: string[] = [];

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'dr-data-'));
	dirs.push(dir);
	vi.stubEnv('CONTENT_DATA_DIR', dir);
	vi.stubEnv('VERCEL', '');
	// The chambers are kept by the backend: these tests get two of them (see chambers/test-support.ts).
	stubBackendChambers();
});

afterAll(async () => {
	vi.unstubAllEnvs();
	await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true })));
});

// A short collection to try the saving on (the FAQ, the chambers and the reviews are kept by the backend now, not here).
const PHOTO = { src: '/assets/article-diabetes.webp', alt: 'x', width: 100, height: 100 };
const video = { title: 'Parking at the clinic', image: PHOTO, sections: [{ heading: 'Why', body: 'Because.' }], plan: { heading: 'Plan', lead: 'Steps', items: ['One'], image: PHOTO }, closing: [] };

describe('create, update and delete a record', () => {
	test('creating a video saves it to a file and puts the built-in items first-class alongside it', async () => {
		const before = (await listRecords('case-studies')).length;
		const result = await createRecord('case-studies', video);
		expect(result.status).toBe(201);
		const saved = JSON.parse(await readFile(path.join(dir, 'case-studies.json'), 'utf8')) as { id: string; title: string }[];
		expect(saved).toHaveLength(before + 1);
		// the newest video goes first
		expect(saved[0]?.title).toBe(video.title);
		expect(saved[0]?.id).toBe('parking-at-the-clinic');
	});

	test('invalid input is rejected with errors and nothing is written', async () => {
		const result = await createRecord('case-studies', { title: '' });
		expect(result.status).toBe(422);
		expect((result.body as { errors: Record<string, string> }).errors.title).toBeDefined();
		await expect(readFile(path.join(dir, 'case-studies.json'), 'utf8')).rejects.toThrow();
	});

	test('updating changes only that record', async () => {
		const created = (await createRecord('case-studies', video)).body as { id: string };
		const result = await updateRecord('case-studies', created.id, { ...video, title: 'Updated title.' });
		expect(result.status).toBe(200);
		const items = await listRecords('case-studies');
		expect(items.find((i) => i.id === created.id)?.title).toBe('Updated title.');
		expect(items.filter((i) => i.id !== created.id).every((i) => i.title !== 'Updated title.')).toBe(true);
	});

	test('updating or deleting a missing record gives 404', async () => {
		expect((await updateRecord('case-studies', 'nope', video)).status).toBe(404);
		expect((await deleteRecord('case-studies', 'nope')).status).toBe(404);
	});

	test('deleting removes the record', async () => {
		const created = (await createRecord('case-studies', video)).body as { id: string };
		const before = (await listRecords('case-studies')).length;
		const result = await deleteRecord('case-studies', created.id);
		expect(result.status).toBe(200);
		expect(await listRecords('case-studies')).toHaveLength(before - 1);
	});

	test('an unknown collection is a 404', async () => {
		expect((await createRecord('secrets', video)).status).toBe(404);
	});

	test('two quick saves in a row never lose each other', async () => {
		const before = (await listRecords('case-studies')).length;
		await Promise.all([
			createRecord('case-studies', { ...video, title: 'Person One' }),
			createRecord('case-studies', { ...video, title: 'Person Two' }),
			createRecord('case-studies', { ...video, title: 'Person Three' }),
		]);
		expect(await listRecords('case-studies')).toHaveLength(before + 3);
	});

});

describe('editing is switched off on a read-only host', () => {
	test('writes return 403 when running on Vercel', async () => {
		vi.stubEnv('VERCEL', '1');
		const result = await createRecord('case-studies', video);
		expect(result.status).toBe(403);
		expect((result.body as { error: string }).error).toMatch(/turned off/i);
	});
});

describe('on a read-only host', () => {
	test('patients and appointments start empty instead of showing demo records', async () => {
		expect((await listRecords('appointments')).length).toBeGreaterThan(0);
		vi.stubEnv('VERCEL', '1');
		expect(await listRecords('appointments')).toEqual([]);
		expect(await listRecords('patients')).toEqual([]);
		// website content is still listed, from what was built into the site
		expect((await listRecords('case-studies')).length).toBeGreaterThan(0);
	});
});

describe('social links', () => {
	test('saving replaces the social links', async () => {
		// This file path is the fallback. With a backend, the same save is PUT /api/settings.
		vi.stubEnv('BACKEND_API_URL', '');
		const result = await saveClinicSettings({ contactSocials: [{ id: 'x', label: 'X', href: 'https://x.com/clinic' }], footerSocials: [] });
		expect(result.status).toBe(200);
		const saved = await readFresh<{ contactSocials: { href: string }[]; footerSocials: unknown[] }>('clinic');
		expect(saved.contactSocials[0]!.href).toBe('https://x.com/clinic');
		expect(saved.footerSocials).toEqual([]);
	});

	test('a link without an address is rejected', async () => {
		vi.stubEnv('BACKEND_API_URL', '');
		expect((await saveClinicSettings({ contactSocials: [{ id: 'x', label: 'X', href: '' }], footerSocials: [] })).status).toBe(422);
	});
});

describe('appointments from the website form', () => {
	const request = { name: 'Jane Visitor', email: 'jane@example.com', phone: '+880 1712-345678', date: '2026-12-01', service: 'General Medicine Consultation', message: 'Cough for a week', website: '' };

	test('are saved as pending website requests', async () => {
		const result = await createWebsiteAppointment(request);
		expect(result.status).toBe(201);
		const list = await listRecords('appointments');
		const saved = list.find((a) => a.patient === 'Jane Visitor')!;
		expect(saved.status).toBe('pending');
		expect(saved.source).toBe('website');
		expect(saved.note).toBe('Cough for a week');
		expect(saved.phone).toBe('+880 1712-345678');
		expect(saved.time).toBe('');
	});

	test('a filled honeypot is silently dropped', async () => {
		const before = (await listRecords('appointments')).length;
		const result = await createWebsiteAppointment({ ...request, website: 'http://spam.example' });
		expect(result.status).toBe(200);
		expect(await listRecords('appointments')).toHaveLength(before);
	});

	test('missing name, bad email and an unknown service are rejected', async () => {
		expect((await createWebsiteAppointment({ ...request, name: '' })).status).toBe(422);
		expect((await createWebsiteAppointment({ ...request, email: 'nope' })).status).toBe(422);
		expect((await createWebsiteAppointment({ ...request, service: 'Hair transplant' })).status).toBe(422);
		expect((await createWebsiteAppointment({ ...request, phone: 'call me' })).status).toBe(422);
	});

	test('on a read-only host the form is told to use email instead', async () => {
		vi.stubEnv('VERCEL', '1');
		expect((await createWebsiteAppointment(request)).status).toBe(503);
	});
});

describe('Bangla versions', () => {
	test('saving Bangla stores it beside the English and changes nothing else', async () => {
		const before = (await listRecords('case-studies'))[0]!;
		const result = await updateRecord('case-studies', before.id, { title: 'নতুন শিরোনাম' }, 'bn');
		expect(result.status).toBe(200);
		const after = (await listRecords('case-studies')).find((item) => item.id === before.id)!;
		expect(after.bn).toMatchObject({ title: 'নতুন শিরোনাম' });
		expect(after.title).toBe(before.title);
	});

	test('editing the English later keeps the saved Bangla', async () => {
		const [first] = await listRecords('case-studies');
		await updateRecord('case-studies', first!.id, { title: 'বাংলা শিরোনাম' }, 'bn');
		await updateRecord('case-studies', first!.id, { ...video, title: 'Changed English title' });
		const after = (await listRecords('case-studies')).find((item) => item.id === first!.id)!;
		expect(after.title).toBe('Changed English title');
		expect(after.bn).toMatchObject({ title: 'বাংলা শিরোনাম' });
	});

	test('a half-empty Bangla form is saved: empty text simply stays English', async () => {
		const [first] = await listRecords('case-studies');
		const result = await updateRecord('case-studies', first!.id, { title: '' }, 'bn');
		expect(result.status).toBe(200);
		expect(((await listRecords('case-studies')).find((i) => i.id === first!.id)!.bn as { title: string }).title).toBe('');
	});

	test('private records have no Bangla version', async () => {
		const [appointment] = await listRecords('appointments');
		const result = await updateRecord('appointments', appointment!.id, { patient: 'x' }, 'bn');
		expect(result.status).toBe(400);
	});

	test('an unknown language is refused', async () => {
		const [first] = await listRecords('case-studies');
		expect((await updateRecord('case-studies', first!.id, {}, 'fr' as never)).status).toBe(400);
	});

	test('on a read-only host the Bangla save is refused like every other save', async () => {
		vi.stubEnv('VERCEL', '1');
		const [first] = await listRecords('case-studies');
		expect((await updateRecord('case-studies', first!.id, { title: 'x' }, 'bn')).status).toBe(403);
	});
});
