import { describe, expect, it } from 'vitest';
import { checkName, cleanName, findAccount, newAccount, normalizePhone, parsePatientAccounts } from './patient-accounts';
import { isKnownNumber, resolvePhoneLogin } from './phone-login';
import { ownItems } from '../portal/patient';

const now = Date.UTC(2026, 11, 3);
const nadia = newAccount('Nadia Rahman', '+880 1799-998801', now);
const settings = { doctorPhone: '+8801680092066', patientPhone: '+8801680092067', compounderPhone: '+8801771771916', compounders: [], patients: [nadia] };

describe('patient accounts', () => {
	it('keeps a number as a plus sign and digits, and cleans a name', () => {
		expect(normalizePhone('+880 1799-998801')).toBe('+8801799998801');
		expect(cleanName('  Nadia   Rahman ')).toBe('Nadia Rahman');
	});

	it('accepts names with letters in any language and refuses the rest', () => {
		expect(checkName('Nadia Rahman')).toEqual({ ok: true, name: 'Nadia Rahman' });
		expect(checkName("Md. Abdullah-Al O'Neil")).toMatchObject({ ok: true });
		expect(checkName('নাদিয়া রহমান')).toMatchObject({ ok: true });
		expect(checkName('')).toEqual({ ok: false, reason: 'empty' });
		expect(checkName('   ')).toEqual({ ok: false, reason: 'empty' });
		expect(checkName('A')).toEqual({ ok: false, reason: 'short' });
		expect(checkName('Rahim 99')).toEqual({ ok: false, reason: 'invalid' });
		expect(checkName('<b>x</b>')).toEqual({ ok: false, reason: 'invalid' });
		expect(checkName('a'.repeat(81))).toEqual({ ok: false, reason: 'long' });
		expect(checkName(42)).toEqual({ ok: false, reason: 'empty' });
	});

	it('finds an account by the digits of the number, however it is written', () => {
		expect(findAccount([nadia], '+8801799998801')?.name).toBe('Nadia Rahman');
		expect(findAccount([nadia], '880 1799 998801')?.name).toBe('Nadia Rahman');
		expect(findAccount([nadia], '+8801799998802')).toBeUndefined();
		expect(findAccount([nadia], '')).toBeUndefined();
	});

	it('reads a saved list safely: broken entries and repeated numbers are dropped', () => {
		expect(parsePatientAccounts('nope')).toBeNull();
		const list = parsePatientAccounts([nadia, { ...nadia, id: 'again' }, { id: 'x' }, null, { id: 'y', name: 'Y', phone: 'abc' }]);
		expect(list).toHaveLength(1);
		expect(list?.[0]?.id).toBe(nadia.id);
	});
});

describe('login and sign-up with a patient account', () => {
	it('a patient who signed up logs in with their own number, as the patient', () => {
		expect(resolvePhoneLogin(settings, '+8801799998801', '123456', 'doctor@example.com')).toEqual({ ok: true, role: 'patient', email: '', phone: '+8801799998801' });
	});

	it('a number nobody has is still refused, and a wrong code is refused first', () => {
		expect(resolvePhoneLogin(settings, '+8801799998802', '123456', 'd@e.com')).toEqual({ ok: false, reason: 'unregistered' });
		expect(resolvePhoneLogin(settings, '+8801799998801', '000000', 'd@e.com')).toEqual({ ok: false, reason: 'code' });
	});

	it('the doctor, the compounder and the demonstration patient keep working', () => {
		expect(resolvePhoneLogin(settings, '+8801111111111', '123456', 'd@e.com')).toMatchObject({ ok: true, role: 'admin' });
		expect(resolvePhoneLogin(settings, '+8803333333333', '123456', 'd@e.com')).toMatchObject({ ok: true, role: 'patient' });
	});

	it('knows which numbers are taken, so the sign-up sends them to the login', () => {
		expect(isKnownNumber(settings, '+8801799998801')).toBe(true);
		expect(isKnownNumber(settings, '+8801680092066')).toBe(true);
		expect(isKnownNumber(settings, '+8801680092067')).toBe(true);
		expect(isKnownNumber(settings, '+8801111111111')).toBe(true);
		expect(isKnownNumber(settings, '+8803333333333')).toBe(true);
		expect(isKnownNumber(settings, '+8801799990000')).toBe(false);
		expect(isKnownNumber(settings, '')).toBe(false);
	});
});

describe('what a patient sees of the shared data', () => {
	const items = [{ id: 'a', patient: '+8801680092067' }, { id: 'b', patient: '+8801799998801' }, { id: 'c' }];
	it('the connected patient sees everything, a new patient only their own', () => {
		expect(ownItems(items, '+8801680092067')).toHaveLength(3);
		expect(ownItems(items, '+8801799998801').map((item) => item.id)).toEqual(['b']);
		expect(ownItems(items, '+8801799990000')).toEqual([]);
	});
});
