import { describe, expect, test } from 'vitest';
import { can, PERMISSION_MODULES } from './permissions';
import { seedCompounders } from './server-store';
import { FULL_ACCESS_PERMISSIONS, parseCompounders } from './store';

describe('the compounder set in the server settings', () => {
	test('is the first compounder, active, with every area and action open', () => {
		const [first, ...others] = seedCompounders({ COMPOUNDER_PHONE: '+8801771771916', COMPOUNDER_EMAIL: 'compounder@gmail.com' });
		expect(others).toHaveLength(0);
		expect(first).toMatchObject({ phone: '+8801771771916', email: 'compounder@gmail.com', active: true, permissions: FULL_ACCESS_PERMISSIONS });
		expect(first!.name.trim()).not.toBe('');
	});

	test('is the fixed compounder when no phone is set, so a missing setting never leaves the door open or closed', () => {
		for (const env of [{}, { COMPOUNDER_PHONE: '  ' }]) {
			const list = seedCompounders(env);
			expect(list).toHaveLength(1);
			expect(list[0]).toMatchObject({ phone: '+8801771771916', email: 'compounder@gmail.com', active: true });
		}
	});

	test('full access has every action of every area the doctor can give, except Finance, which waits for the doctor', () => {
		const given = PERMISSION_MODULES.filter((module) => module.id !== 'finance');
		for (const module of given) for (const action of module.actions) expect(can(FULL_ACCESS_PERMISSIONS, module.id, action)).toBe(true);
		expect(Object.keys(FULL_ACCESS_PERMISSIONS)).toHaveLength(given.length);
		expect(can(FULL_ACCESS_PERMISSIONS, 'finance', 'view')).toBe(false);
	});
});

describe('reading a saved list of compounders', () => {
	test('a good list comes back with missing details filled in and permissions cleaned', () => {
		const list = parseCompounders([{ id: 'a', name: 'A', phone: '+8801700000000', active: true, permissions: { blog: ['view', 'fly'], nothing: ['view'] } }]);
		expect(list).toEqual([{ id: 'a', name: 'A', phone: '+8801700000000', email: '', active: true, permissions: { blog: ['view'] }, createdAt: 0 }]);
	});

	test('anything that is not a list of compounders is refused', () => {
		expect(parseCompounders(null)).toBeNull();
		expect(parseCompounders({})).toBeNull();
		expect(parseCompounders([{ id: 1 }])).toBeNull();
	});
});
