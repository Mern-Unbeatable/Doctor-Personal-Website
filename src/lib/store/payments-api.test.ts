import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { createRecord, deleteRecord, listRecords, updateRecord, type Actor } from './admin-api';
import { getAdminConfig } from '../dashboard/admin-config';
import { getChambers } from './collections';
import { writeCompounders } from '../staff/server-store';
import type { Compounder } from '../staff/store';
import type { PaymentEntry } from './collections';

/**
 * The patient collections: a compounder records what a patient paid, the hospital charge of that hospital is taken off,
 * and the doctor's Finance page reads the result. Each test has its own data folder.
 */

let dir = '';
const dirs: string[] = [];

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'dr-pay-'));
	dirs.push(dir);
	vi.stubEnv('CONTENT_DATA_DIR', dir);
	vi.stubEnv('VERCEL', '');
});

afterAll(async () => {
	vi.unstubAllEnvs();
	await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true })));
});

const DOCTOR: Actor = { role: 'admin', name: 'Dr. Thomas' };
const TODAY = new Date().toISOString().slice(0, 10);

const nadia: Compounder = { id: 'cmp-nadia', name: 'Nadia Rahman', phone: '+8801711000001', email: '', active: true, permissions: {}, createdAt: 0 };
const asCompounder = (item: Compounder): Actor => ({ role: 'compounder', name: item.name, phone: item.phone });

/** The chambers the site starts with: the first is the hospital we use, the second another one. */
const [first, second] = getChambers();

/** Gives a chamber a charge rule, saved the way the Chambers form saves it. */
async function setRule(chamberId: string, chargeType: string, hospitalCharge: string) {
	const config = getAdminConfig('chambers')!;
	const chamber = (await listRecords('chambers')).find((item) => item.id === chamberId)!;
	const result = await updateRecord('chambers', chamberId, { ...config.toForm(chamber), chargeType, hospitalCharge });
	expect(result.status, JSON.stringify(result.body)).toBe(200);
}

const body = (over: Record<string, unknown> = {}) => ({ date: TODAY, source: first!.id, patientName: 'Stacy Mitchell', patientPhone: '+8801680092067', amount: '1000', note: '', ...over });
const paymentsList = async () => (await listRecords('payments')) as unknown as PaymentEntry[];

describe('the hospital charge on the Chambers page', () => {
	test('a chamber keeps its charge, and the public site never gets the charge', async () => {
		await setRule(first!.id, 'fixed', '200');
		const saved = (await listRecords('chambers')).find((item) => item.id === first!.id)!;
		expect(saved).toMatchObject({ chargeType: 'fixed', hospitalCharge: '200' });
		expect(saved).not.toHaveProperty('hospital');
		const publicChamber = getChambers().find((item) => item.id === first!.id)!;
		expect(publicChamber).not.toHaveProperty('hospitalCharge');
		expect(publicChamber).not.toHaveProperty('chargeType');
	});

	test('no charge needs no amount; a charge needs one, and a percentage cannot pass 100', async () => {
		const config = getAdminConfig('chambers')!;
		const chamber = (await listRecords('chambers')).find((item) => item.id === first!.id)!;
		const form = config.toForm(chamber);
		expect((await updateRecord('chambers', first!.id, { ...form, chargeType: '', hospitalCharge: '' })).status).toBe(200);
		expect((await updateRecord('chambers', first!.id, { ...form, chargeType: 'fixed', hospitalCharge: '' })).status).toBe(422);
		expect((await updateRecord('chambers', first!.id, { ...form, chargeType: 'percent', hospitalCharge: '120' })).status).toBe(422);
		expect((await updateRecord('chambers', first!.id, { ...form, chargeType: 'percent', hospitalCharge: '20' })).status).toBe(200);
	});
});

describe('the doctor records a collection', () => {
	test('a fixed charge is taken off: collected, charge and net are saved with the hospital and who recorded it', async () => {
		await setRule(first!.id, 'fixed', '200');
		const result = await createRecord('payments', body(), DOCTOR);
		expect(result.status, JSON.stringify(result.body)).toBe(201);
		const [payment] = await paymentsList();
		expect(payment).toMatchObject({
			source: first!.id,
			hospital: first!.name,
			patientName: 'Stacy Mitchell',
			patientPhone: '+8801680092067',
			amount: 1000,
			chargeType: 'fixed',
			chargeValue: 200,
			charge: 200,
			net: 800,
			compounderId: 'admin',
			compounderName: 'Dr. Thomas',
		});
	});

	test('a percentage follows the amount, to the cent, and a hospital with no charge takes nothing', async () => {
		await setRule(first!.id, 'percent', '12.5');
		await createRecord('payments', body({ amount: '333' }), DOCTOR);
		await setRule(second!.id, '', '');
		await createRecord('payments', body({ source: second!.id, amount: '500' }), DOCTOR);
		const list = await paymentsList();
		const byHospital = (id: string) => list.find((item) => item.source === id)!;
		expect(byHospital(first!.id)).toMatchObject({ charge: 41.63, net: 291.37 });
		expect(byHospital(second!.id)).toMatchObject({ chargeType: 'none', charge: 0, net: 500 });
		// A chamber is the hospital: payments carry the chamber name.
		expect(byHospital(second!.id).hospital).toBe(second!.name);
	});

	test('the amount cannot be less than a fixed charge, and must be a real amount', async () => {
		await setRule(first!.id, 'fixed', '200');
		const low = await createRecord('payments', body({ amount: '150' }), DOCTOR);
		expect(low.status).toBe(422);
		expect(low.body.errors).toHaveProperty('amount');
		expect((await createRecord('payments', body({ amount: '' }), DOCTOR)).status).toBe(422);
		expect((await createRecord('payments', body({ amount: '10.555' }), DOCTOR)).status).toBe(422);
		expect((await createRecord('payments', body({ patientName: '' }), DOCTOR)).status).toBe(422);
		expect((await createRecord('payments', body({ date: '2999-01-01' }), DOCTOR)).status).toBe(422);
		expect(await paymentsList()).toEqual([]);
	});

	test('changing the hospital charge later does not change an older collection', async () => {
		await setRule(first!.id, 'fixed', '200');
		await createRecord('payments', body(), DOCTOR);
		await setRule(first!.id, 'fixed', '500');
		await createRecord('payments', body({ patientName: 'Amy Dunham' }), DOCTOR);
		const list = await paymentsList();
		expect(list.find((item) => item.patientName === 'Stacy Mitchell')).toMatchObject({ charge: 200, net: 800 });
		expect(list.find((item) => item.patientName === 'Amy Dunham')).toMatchObject({ charge: 500, net: 500 });
	});

	test('the doctor can correct an amount: the charge is worked out again with the rule the collection was saved with', async () => {
		await setRule(first!.id, 'percent', '10');
		await createRecord('payments', body(), DOCTOR);
		await setRule(first!.id, 'percent', '50');
		const [payment] = await paymentsList();
		const result = await updateRecord('payments', payment!.id, body({ amount: '2000' }), 'en', DOCTOR);
		expect(result.status, JSON.stringify(result.body)).toBe(200);
		const [changed] = await paymentsList();
		expect(changed).toMatchObject({ amount: 2000, chargeValue: 10, charge: 200, net: 1800, compounderName: 'Dr. Thomas' });
		expect((await deleteRecord('payments', payment!.id)).status).toBe(200);
		expect(await paymentsList()).toEqual([]);
	});
});

describe('a compounder records a collection for the hospital the doctor gave them', () => {
	test('without a hospital nothing can be saved', async () => {
		await writeCompounders([{ ...nadia }]);
		await setRule(first!.id, 'fixed', '200');
		const result = await createRecord('payments', body(), asCompounder(nadia));
		expect(result.status).toBe(403);
		expect(String(result.body.error)).toContain('chamber');
		expect(await paymentsList()).toEqual([]);
	});

	test('their own hospital works, the charge is taken off, and the collection carries their name', async () => {
		await writeCompounders([{ ...nadia, chamberId: first!.id }]);
		await setRule(first!.id, 'fixed', '200');
		const result = await createRecord('payments', body({ source: 'anything-else-is-ignored-below' }), asCompounder(nadia));
		expect(result.status).toBe(422);
		const ok = await createRecord('payments', body(), asCompounder(nadia));
		expect(ok.status, JSON.stringify(ok.body)).toBe(201);
		expect((await paymentsList())[0]).toMatchObject({ hospital: first!.name, charge: 200, net: 800, compounderId: 'cmp-nadia', compounderName: 'Nadia Rahman' });
	});

	test('another hospital is refused, even when the request names it', async () => {
		await writeCompounders([{ ...nadia, chamberId: first!.id }]);
		const result = await createRecord('payments', body({ source: second!.id }), asCompounder(nadia));
		expect(result.status).toBe(422);
		expect(result.body.errors).toHaveProperty('source');
		expect(await paymentsList()).toEqual([]);
	});

	test('a compounder who is switched off, or no longer on the list, cannot record anything', async () => {
		await writeCompounders([{ ...nadia, chamberId: first!.id, active: false }]);
		expect((await createRecord('payments', body(), asCompounder(nadia))).status).toBe(403);
		await writeCompounders([]);
		expect((await createRecord('payments', body(), asCompounder(nadia))).status).toBe(403);
	});
});
