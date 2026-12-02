import { describe, expect, test } from 'vitest';
import {
	ADMIN_ONLY_AREAS,
	PERMISSION_ACTIONS,
	PERMISSION_MODULES,
	accessibleModules,
	can,
	isAdminOnly,
	hasFullAccess,
	setAction,
	setModule,
	type Permissions,
} from './permissions';
import {
	COMPOUNDER_STORAGE_KEY,
	DEFAULT_PERMISSIONS,
	OFF_BY_DEFAULT,
	PERMISSIONS_VERSION,
	SAMPLE_COMPOUNDERS,
	addCompounder,
	loadCompounders,
	parseCompounders,
	saveCompounders,
	setCompounderActive,
	setCompounderPermissions,
	updateCompounder,
	validateCompounder,
	type StorageLike,
} from './store';

const NOW = 1_700_000_000_000;

function memory(): StorageLike & { data: Map<string, string> } {
	const data = new Map<string, string>();
	return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) };
}

describe('permission catalogue', () => {
	test('the eight actions, and the modules the doctor can hand out', () => {
		expect([...PERMISSION_ACTIONS]).toEqual(['view', 'create', 'add', 'edit', 'update', 'delete', 'publish', 'manage']);
		const ids = PERMISSION_MODULES.map((module) => module.id);
		for (const id of ['appointments', 'patients', 'blog', 'about', 'faq', 'website', 'packages', 'fees', 'documents']) expect(ids).toContain(id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	test('every module can be viewed and offers only known actions', () => {
		for (const module of PERMISSION_MODULES) {
			expect(module.actions[0], module.id).toBe('view');
			for (const action of module.actions) expect(PERMISSION_ACTIONS).toContain(action);
			expect(new Set(module.actions).size).toBe(module.actions.length);
		}
	});

	test("managing compounders and the doctor's login are never handed out", () => {
		for (const area of ['compounders', 'account']) {
			expect(ADMIN_ONLY_AREAS).toContain(area);
			expect(isAdminOnly(area)).toBe(true);
		}
		expect(isAdminOnly('blog')).toBe(false);
		// Finance, Messages and the clinic Settings can be given, but only by the doctor ticking them.
		for (const area of ['finance', 'messages', 'settings']) expect(isAdminOnly(area)).toBe(false);
		expect(PERMISSION_MODULES.map((module) => module.id as string).filter(isAdminOnly)).toEqual([]);
	});
});

describe('granting and revoking', () => {
	test('nothing is allowed until it is granted', () => {
		expect(can({}, 'blog', 'view')).toBe(false);
		expect(can({}, 'blog', 'edit')).toBe(false);
	});

	test('the example from the doctor: create and edit blog posts, but not publish or delete', () => {
		let p: Permissions = {};
		p = setAction(p, 'blog', 'create', true);
		p = setAction(p, 'blog', 'edit', true);
		expect(can(p, 'blog', 'view')).toBe(true);
		expect(can(p, 'blog', 'create')).toBe(true);
		expect(can(p, 'blog', 'edit')).toBe(true);
		expect(can(p, 'blog', 'publish')).toBe(false);
		expect(can(p, 'blog', 'delete')).toBe(false);
	});

	test('granting any action also grants viewing, and revoking viewing takes everything in the module away', () => {
		let p = setAction({}, 'faq', 'edit', true);
		expect(can(p, 'faq', 'view')).toBe(true);
		p = setAction(p, 'faq', 'view', false);
		expect(can(p, 'faq', 'edit')).toBe(false);
		expect(p.faq).toBeUndefined();
	});

	test('revoking one action keeps the others', () => {
		let p = setAction(setAction({}, 'blog', 'create', true), 'blog', 'edit', true);
		p = setAction(p, 'blog', 'create', false);
		expect(can(p, 'blog', 'edit')).toBe(true);
		expect(can(p, 'blog', 'create')).toBe(false);
	});

	test('an action a module does not offer is ignored', () => {
		const p = setAction({}, 'fees', 'delete', true);
		expect(p).toEqual({});
	});

	test('setModule gives every action the module offers, and takes the whole module away again', () => {
		let p = setModule({}, 'packages', true);
		expect(p.packages).toEqual(['view', 'add', 'edit', 'update', 'delete', 'publish']);
		expect(hasFullAccess(p, 'packages')).toBe(true);
		p = setModule(p, 'packages', false);
		expect(p.packages).toBeUndefined();
		expect(hasFullAccess(p, 'packages')).toBe(false);
	});

	test('an older list that opens only some actions is not full access', () => {
		const p = setAction({}, 'blog', 'edit', true);
		expect(can(p, 'blog', 'view')).toBe(true);
		expect(hasFullAccess(p, 'blog')).toBe(false);
	});

	test('changing one module does not touch another, and the input is never changed', () => {
		const before: Permissions = { blog: ['view', 'edit'] };
		const after = setAction(before, 'faq', 'view', true);
		expect(before).toEqual({ blog: ['view', 'edit'] });
		expect(after.blog).toEqual(['view', 'edit']);
	});

	test('actions are kept in the order the module lists them', () => {
		let p = setAction({}, 'blog', 'publish', true);
		p = setAction(p, 'blog', 'create', true);
		expect(p.blog).toEqual(['view', 'create', 'publish']);
	});
});

describe('what a compounder can open', () => {
	test('accessibleModules lists the viewable modules in catalogue order', () => {
		const p: Permissions = { faq: ['view'], appointments: ['view', 'edit'] };
		const order = PERMISSION_MODULES.map((module) => module.id);
		const result = accessibleModules(p);
		expect(result).toEqual(order.filter((id) => id === 'appointments' || id === 'faq'));
	});

	test('a revoked module disappears from the list', () => {
		const p = setModule({ faq: ['view'], blog: ['view'] }, 'faq', false);
		expect(accessibleModules(p)).toEqual(['blog']);
	});
});

describe('compounder details', () => {
	const input = { name: 'Nadia Rahman', countryCode: '+880', phone: '01712345678', email: 'nadia@example.com' };

	test('a valid compounder is added: active, with no access until the doctor grants it', () => {
		const result = addCompounder([], input, NOW);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.list).toHaveLength(1);
		expect(result.list[0]).toMatchObject({ name: 'Nadia Rahman', phone: '+8801712345678', email: 'nadia@example.com', active: true, permissions: {}, createdAt: NOW });
		expect(result.list[0]!.id).toMatch(/^[\w-]+$/);
	});

	test('a missing name, a wrong phone number and a wrong email are each named', () => {
		const bad = validateCompounder({ name: ' ', countryCode: '+880', phone: '12', email: 'nope' }, []);
		expect(bad.ok).toBe(false);
		if (bad.ok) return;
		expect(Object.keys(bad.errors).sort()).toEqual(['email', 'name', 'phone']);
	});

	test('the email is optional', () => {
		expect(validateCompounder({ ...input, email: '' }, []).ok).toBe(true);
	});

	test('the same phone number cannot be used twice, but a compounder keeps their own on edit', () => {
		const first = addCompounder([], input, NOW);
		if (!first.ok) throw new Error('setup');
		const duplicate = addCompounder(first.list, { ...input, name: 'Other Person' }, NOW);
		expect(duplicate.ok).toBe(false);
		if (!duplicate.ok) expect(duplicate.errors).toHaveProperty('phone');
		const own = updateCompounder(first.list, first.list[0]!.id, { ...input, name: 'Nadia R.' });
		expect(own.ok).toBe(true);
		if (own.ok) expect(own.list[0]!.name).toBe('Nadia R.');
	});

	test('editing keeps the permissions and the status', () => {
		const first = addCompounder([], input, NOW);
		if (!first.ok) throw new Error('setup');
		const id = first.list[0]!.id;
		const withAccess = setCompounderPermissions(setCompounderActive(first.list, id, false), id, { blog: ['view', 'edit'] });
		const edited = updateCompounder(withAccess, id, { ...input, name: 'Nadia Khan' });
		if (!edited.ok) throw new Error('edit');
		expect(edited.list[0]).toMatchObject({ name: 'Nadia Khan', active: false, permissions: { blog: ['view', 'edit'] } });
	});

	test('active and inactive, and permissions, change only that compounder', () => {
		const list = SAMPLE_COMPOUNDERS;
		const id = list[0]!.id;
		const paused = setCompounderActive(list, id, false);
		expect(paused[0]!.active).toBe(false);
		expect(paused[1]).toEqual(list[1]);
		const granted = setCompounderPermissions(list, id, { faq: ['view'] });
		expect(granted[0]!.permissions).toEqual({ faq: ['view'] });
		expect(list[0]!.permissions).not.toEqual({ faq: ['view'] });
	});

	test('permissions that are not allowed are cleaned when they are saved', () => {
		const list = setCompounderPermissions(SAMPLE_COMPOUNDERS, SAMPLE_COMPOUNDERS[0]!.id, { blog: ['edit', 'fly' as never], nothing: ['view'] } as never);
		expect(list[0]!.permissions).toEqual({ blog: ['view', 'edit'] });
	});
});

describe('sample compounders and saving', () => {
	test('there are two examples, one active and one not, with different access', () => {
		expect(SAMPLE_COMPOUNDERS.length).toBeGreaterThanOrEqual(2);
		expect(SAMPLE_COMPOUNDERS.some((c) => c.active)).toBe(true);
		expect(SAMPLE_COMPOUNDERS.some((c) => !c.active)).toBe(true);
		const first = SAMPLE_COMPOUNDERS[0]!;
		expect(can(first.permissions, 'blog', 'create')).toBe(true);
		expect(can(first.permissions, 'blog', 'publish')).toBe(false);
		expect(new Set(SAMPLE_COMPOUNDERS.map((c) => c.phone)).size).toBe(SAMPLE_COMPOUNDERS.length);
	});

	test('nothing saved gives the examples; what is saved comes back', () => {
		const storage = memory();
		expect(loadCompounders(storage)).toEqual(SAMPLE_COMPOUNDERS);
		const changed = setCompounderActive(SAMPLE_COMPOUNDERS, SAMPLE_COMPOUNDERS[0]!.id, false);
		saveCompounders(storage, changed);
		expect(storage.data.has(COMPOUNDER_STORAGE_KEY)).toBe(true);
		expect(loadCompounders(storage)).toEqual(changed);
	});

	test('damaged saved data gives the examples instead of an error', () => {
		const storage = memory();
		storage.setItem(COMPOUNDER_STORAGE_KEY, '{oops');
		expect(loadCompounders(storage)).toEqual(SAMPLE_COMPOUNDERS);
		storage.setItem(COMPOUNDER_STORAGE_KEY, JSON.stringify([{ id: 1 }]));
		expect(loadCompounders(storage)).toEqual(SAMPLE_COMPOUNDERS);
	});

	test('an empty saved list stays empty (the doctor removed everyone)', () => {
		const storage = memory();
		saveCompounders(storage, []);
		expect(loadCompounders(storage)).toEqual([]);
	});
});

describe('areas added after a compounder was saved', () => {
	const saved = (over: Record<string, unknown> = {}) => ({ id: 'old', name: 'Old', phone: '+8801700000001', email: '', active: true, createdAt: 0, ...over });

	test('Patient Collections is given once to a compounder saved before it existed, with the other areas as the doctor left them', () => {
		const [list] = parseCompounders([saved({ permissions: { appointments: ['view'], blog: ['view', 'create'] } })])!;
		expect(list!.permissions).toEqual({ appointments: ['view'], blog: ['view', 'create'], collections: ['view', 'add'] });
		expect(list!.permissionsVersion).toBe(PERMISSIONS_VERSION);
	});

	test('a compounder who already has the new version keeps exactly what the doctor ticked, also when Collections is unticked', () => {
		const [list] = parseCompounders([saved({ permissionsVersion: PERMISSIONS_VERSION, permissions: { appointments: ['view'] } })])!;
		expect(list!.permissions).toEqual({ appointments: ['view'] });
	});

	test('an area that starts closed is not opened for an older compounder, and a new compounder starts with Collections open', () => {
		expect(OFF_BY_DEFAULT).toEqual(expect.arrayContaining(['finance', 'messages', 'settings']));
		expect(OFF_BY_DEFAULT).not.toContain('collections');
		expect(DEFAULT_PERMISSIONS.collections).toEqual(['view', 'add']);
		const added = addCompounder([], { name: 'New One', countryCode: '+880', phone: '1711223344', email: '' }, 1);
		expect(added.ok && added.value.permissions.collections).toEqual(['view', 'add']);
		expect(added.ok && added.value.permissionsVersion).toBe(PERMISSIONS_VERSION);
	});

	test('the list that was migrated is saved with the new version, so unticking Collections afterwards sticks', () => {
		const [migrated] = parseCompounders([saved({ permissions: { blog: ['view'] } })])!;
		const unticked = setCompounderPermissions([migrated!], 'old', { blog: ['view'] });
		const [again] = parseCompounders(JSON.parse(JSON.stringify(unticked)))!;
		expect(again!.permissions).toEqual({ blog: ['view'] });
	});
});
