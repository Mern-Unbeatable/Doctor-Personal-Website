import { describe, expect, test } from 'vitest';
import { resolveBackendLogin } from './backend-login';
import type { Compounder } from '../staff/store';

const compounder = (over: Partial<Compounder>): Compounder => ({ id: 'cmp-main', name: 'Compounder', phone: '+8801771771916', email: 'compounder@gmail.com', active: true, permissions: {}, createdAt: 0, ...over }) as Compounder;
const EMAIL = 'doctor@example.com';

describe('a backend sign-in becomes a dashboard session', () => {
	test('the doctor opens the doctor dashboard', () => {
		expect(resolveBackendLogin({ role: 'DOCTOR', phone: '+8801712345678', name: 'Dr. Kalam' }, [], EMAIL)).toEqual({ ok: true, role: 'admin', email: EMAIL, phone: '+8801712345678' });
	});

	test('a patient opens the patient dashboard under their own number', () => {
		expect(resolveBackendLogin({ role: 'PATIENT', phone: '+8801733333333', name: 'Salam' }, [], EMAIL)).toEqual({ ok: true, role: 'patient', email: '', phone: '+8801733333333' });
	});

	test('a compounder the doctor added here keeps their own permissions', () => {
		const list = [compounder({}), compounder({ id: 'cmp-2', phone: '+8801722222222', email: 'two@example.com' })];
		expect(resolveBackendLogin({ role: 'COMPOUNDER', phone: '+8801722222222', name: 'C' }, list, EMAIL)).toMatchObject({ ok: true, role: 'compounder', phone: '+8801722222222', email: 'two@example.com' });
	});

	test('a backend compounder not added here yet gets the main compounder', () => {
		expect(resolveBackendLogin({ role: 'COMPOUNDER', phone: '+8801722222222', name: 'C' }, [compounder({})], EMAIL)).toMatchObject({ ok: true, role: 'compounder', phone: '+8801771771916' });
	});

	test('a switched-off compounder is refused, and so is a compounder when none is active', () => {
		expect(resolveBackendLogin({ role: 'COMPOUNDER', phone: '+8801771771916', name: 'C' }, [compounder({ active: false })], EMAIL)).toEqual({ ok: false, reason: 'inactive' });
		expect(resolveBackendLogin({ role: 'COMPOUNDER', phone: '+8801722222222', name: 'C' }, [], EMAIL)).toEqual({ ok: false, reason: 'unregistered' });
	});

	test('a role the website does not know opens nothing', () => {
		expect(resolveBackendLogin({ role: 'ADMIN', phone: '+8801700000000', name: 'x' }, [compounder({})], EMAIL)).toEqual({ ok: false, reason: 'unregistered' });
	});
});
