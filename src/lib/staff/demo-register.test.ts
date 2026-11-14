import { describe, expect, test } from 'vitest';
import { PERMISSION_MODULES, can } from './permissions';
import { DEMO_STARTER_PERMISSIONS, SAMPLE_COMPOUNDERS, registerDemoCompounder, upgradeDemoCompounders } from './store';

const NOW = 1_800_000_000_000;

describe('trying the compounder dashboard with your own number (demonstration)', () => {
	test('the number is added as an active compounder with a small starter access', () => {
		const result = registerDemoCompounder(SAMPLE_COMPOUNDERS, '+8801680092066', NOW);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.list).toHaveLength(SAMPLE_COMPOUNDERS.length + 1);
		expect(result.value).toMatchObject({ phone: '+8801680092066', active: true, createdAt: NOW, permissions: DEMO_STARTER_PERMISSIONS });
		expect(result.value.name.trim()).not.toBe('');
		// the examples are untouched
		expect(result.list.slice(0, SAMPLE_COMPOUNDERS.length)).toEqual(SAMPLE_COMPOUNDERS);
	});

	test('the demo access has every area the doctor can give, and none of the admin-only areas', () => {
		for (const module of PERMISSION_MODULES) for (const action of module.actions) expect(can(DEMO_STARTER_PERMISSIONS, module.id, action)).toBe(true);
		expect(Object.keys(DEMO_STARTER_PERMISSIONS)).toHaveLength(PERMISSION_MODULES.length);
	});

	test('an older demo compounder gets the full access, others are untouched', () => {
		const old = [...SAMPLE_COMPOUNDERS, { id: 'x', name: 'Demo compounder', phone: '+8801680092066', email: '', active: true, permissions: { appointments: ['view'] }, createdAt: 1 }];
		const next = upgradeDemoCompounders(old);
		expect(next[2]!.permissions).toEqual(DEMO_STARTER_PERMISSIONS);
		expect(next.slice(0, 2)).toEqual(SAMPLE_COMPOUNDERS);
	});

	test('a number that is already in the list is not added twice', () => {
		const result = registerDemoCompounder(SAMPLE_COMPOUNDERS, SAMPLE_COMPOUNDERS[0]!.phone, NOW);
		expect(result.ok).toBe(false);
	});

	test('something that is not a phone number is refused', () => {
		expect(registerDemoCompounder(SAMPLE_COMPOUNDERS, 'abc', NOW).ok).toBe(false);
		expect(registerDemoCompounder(SAMPLE_COMPOUNDERS, '', NOW).ok).toBe(false);
	});

	test('a number of another country is added too', () => {
		const result = registerDemoCompounder([], '+919876543210', NOW);
		expect(result.ok).toBe(true);
		if (result.ok) expect(result.value.phone).toBe('+919876543210');
	});
});
