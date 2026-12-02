import { describe, expect, test } from 'vitest';
import { can, PERMISSION_MODULES } from './permissions';
import { seedCompounders } from './server-store';
import { DEFAULT_PERMISSIONS, FULL_ACCESS_PERMISSIONS, parseCompounders } from './store';

describe('the compounder set in the server settings', () => {
	test('is the first compounder, active, with the default areas (all but Finance, Messages and Clinic Settings)', () => {
		const [first, ...others] = seedCompounders({ COMPOUNDER_PHONE: '+8801771771916', COMPOUNDER_EMAIL: 'compounder@gmail.com' });
		expect(others).toHaveLength(0);
		expect(first).toMatchObject({ phone: '+8801771771916', email: 'compounder@gmail.com', active: true });
		expect(first!.permissions).toEqual(DEFAULT_PERMISSIONS);
		for (const off of ['finance', 'messages', 'settings']) expect(first!.permissions).not.toHaveProperty(off);
		expect(first!.name.trim()).not.toBe('');
	});

	test('is the fixed compounder when no phone is set, so a missing setting never leaves the door open or closed', () => {
		for (const env of [{}, { COMPOUNDER_PHONE: '  ' }]) {
			const list = seedCompounders(env);
			expect(list).toHaveLength(1);
			expect(list[0]).toMatchObject({ phone: '+8801771771916', email: 'compounder@gmail.com', active: true });
		}
	});

	test('full access (every box ticked) has every action of every area the doctor can give', () => {
		for (const module of PERMISSION_MODULES) for (const action of module.actions) expect(can(FULL_ACCESS_PERMISSIONS, module.id, action)).toBe(true);
		expect(Object.keys(FULL_ACCESS_PERMISSIONS)).toHaveLength(PERMISSION_MODULES.length);
	});
});

describe('reading a saved list of compounders', () => {
	test('a good list comes back with missing details filled in and permissions cleaned', () => {
		const list = parseCompounders([{ id: 'a', name: 'A', phone: '+8801700000000', active: true, permissions: { blog: ['view', 'fly'], nothing: ['view'] } }]);
		// A list saved before Patient Collections existed is given it once, like a new compounder.
		expect(list).toEqual([{ id: 'a', name: 'A', phone: '+8801700000000', email: '', active: true, permissions: { blog: ['view'], collections: ['view', 'add'] }, createdAt: 0, permissionsVersion: 2 }]);
	});

	test('anything that is not a list of compounders is refused', () => {
		expect(parseCompounders(null)).toBeNull();
		expect(parseCompounders({})).toBeNull();
		expect(parseCompounders([{ id: 1 }])).toBeNull();
	});
});
