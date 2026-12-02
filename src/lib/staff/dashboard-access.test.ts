import { describe, expect, test } from 'vitest';
import { mayOpenDashboardPath, mayUseAdminApi } from './dashboard-access';
import { ADMIN_CONFIGS } from '../dashboard/admin-config';
import { DASHBOARD_NAV } from '../dashboard/content';
import { PERMISSION_MODULES, type Permissions } from './permissions';

/** Every action of every area ticked, as the doctor could tick them. */
const FULL_ACCESS_PERMISSIONS = Object.fromEntries(PERMISSION_MODULES.map((module) => [module.id, module.actions])) as Permissions;

const BLOGGER: Permissions = { blog: ['view', 'create', 'edit'], faq: ['view'], fees: ['view'] };

describe('which dashboard pages a compounder may open', () => {
	test('the overview and the restricted page are always open', () => {
		expect(mayOpenDashboardPath({}, '/dashboard')).toBe(true);
		expect(mayOpenDashboardPath({}, '/dashboard/restricted')).toBe(true);
	});
	test('an area opens when viewing it was given, with the pages below it', () => {
		expect(mayOpenDashboardPath(BLOGGER, '/dashboard/blog')).toBe(true);
		expect(mayOpenDashboardPath(BLOGGER, '/dashboard/blog/new')).toBe(true);
		expect(mayOpenDashboardPath(BLOGGER, '/dashboard/faq')).toBe(true);
		expect(mayOpenDashboardPath(BLOGGER, '/dashboard/reviews')).toBe(false);
	});
	test('the About page opens and saves with About Section access, and not without it', () => {
		const about: Permissions = { about: ['view', 'edit', 'update'] };
		expect(mayOpenDashboardPath(about, '/dashboard/about')).toBe(true);
		expect(mayOpenDashboardPath(BLOGGER, '/dashboard/about')).toBe(false);
		expect(mayUseAdminApi(about, 'PUT', '/api/admin/about')).toBe(true);
		expect(mayUseAdminApi(BLOGGER, 'PUT', '/api/admin/about')).toBe(false);
		expect(mayUseAdminApi({ about: ['view'] }, 'PUT', '/api/admin/about')).toBe(false);
	});
	test('the Fees page opens with Package or Consultation Fees access', () => {
		expect(mayOpenDashboardPath(BLOGGER, '/dashboard/fees')).toBe(true);
		expect(mayOpenDashboardPath({ packages: ['view'] }, '/dashboard/fees')).toBe(true);
	});
	test('Settings, Finance, Messages and Compounders stay closed, even when everything else is given', () => {
		const everything: Permissions = Object.fromEntries(
			['appointments', 'patients', 'blog', 'faq', 'website', 'packages', 'fees', 'chambers', 'reviews'].map((id) => [id, ['view', 'create', 'add', 'edit', 'update', 'delete']]),
		);
		for (const page of ['settings', 'finance', 'income', 'messages', 'compounders', 'something-else']) expect(mayOpenDashboardPath(everything, `/dashboard/${page}`)).toBe(false);
	});
	test('Finance opens only when the doctor gives it, and saving needs the matching action', () => {
		const viewer: Permissions = { finance: ['view'] };
		expect(mayOpenDashboardPath(viewer, '/dashboard/finance')).toBe(true);
		expect(mayOpenDashboardPath(viewer, '/dashboard/income')).toBe(true);
		expect(mayUseAdminApi(viewer, 'GET', '/api/admin/income')).toBe(true);
		expect(mayUseAdminApi(viewer, 'POST', '/api/admin/income')).toBe(false);
		const keeper: Permissions = { finance: ['view', 'add', 'edit', 'delete'] };
		expect(mayUseAdminApi(keeper, 'POST', '/api/admin/income')).toBe(true);
		expect(mayUseAdminApi(keeper, 'PUT', '/api/admin/income/x')).toBe(true);
		expect(mayUseAdminApi(keeper, 'DELETE', '/api/admin/income/x')).toBe(true);
		// Settings and Compounders stay the doctor's alone.
		expect(mayOpenDashboardPath(keeper, '/dashboard/settings')).toBe(false);
		expect(mayOpenDashboardPath(keeper, '/dashboard/compounders')).toBe(false);
	});
	test('a path outside the dashboard is not opened by this check', () => {
		expect(mayOpenDashboardPath(BLOGGER, '/admin/blog')).toBe(false);
		expect(mayOpenDashboardPath(BLOGGER, '/dashboardx/blog')).toBe(false);
	});
});

describe('what a compounder may save through the dashboard API', () => {
	test('reading needs view, creating needs create or add, changing needs edit or update', () => {
		expect(mayUseAdminApi(BLOGGER, 'GET', '/api/admin/blog')).toBe(true);
		expect(mayUseAdminApi(BLOGGER, 'POST', '/api/admin/blog')).toBe(true);
		expect(mayUseAdminApi(BLOGGER, 'PUT', '/api/admin/blog/b1')).toBe(true);
		expect(mayUseAdminApi(BLOGGER, 'POST', '/api/admin/blog/b1')).toBe(true);
	});
	test('delete is refused when delete was not given', () => {
		expect(mayUseAdminApi(BLOGGER, 'DELETE', '/api/admin/blog/b1')).toBe(false);
		expect(mayUseAdminApi({ blog: ['view', 'delete'] }, 'DELETE', '/api/admin/blog/b1')).toBe(true);
	});
	test('view only cannot create or change', () => {
		expect(mayUseAdminApi(BLOGGER, 'POST', '/api/admin/faq')).toBe(false);
		expect(mayUseAdminApi(BLOGGER, 'PUT', '/api/admin/faq/f1')).toBe(false);
		expect(mayUseAdminApi(BLOGGER, 'GET', '/api/admin/faq')).toBe(true);
	});
	test('an area that was not given is refused for every request', () => {
		for (const method of ['GET', 'POST', 'PUT', 'DELETE']) expect(mayUseAdminApi(BLOGGER, method, '/api/admin/reviews/r1')).toBe(false);
	});
	test('the clinic settings and the compounder list are never open to a compounder', () => {
		const all: Permissions = { blog: ['view', 'create', 'edit', 'delete'] };
		for (const collection of ['clinic', 'compounders', 'unknown']) for (const method of ['GET', 'POST', 'PUT', 'DELETE']) expect(mayUseAdminApi(all, method, `/api/admin/${collection}`)).toBe(false);
	});
	test('an upload needs a right to create or change something', () => {
		expect(mayUseAdminApi(BLOGGER, 'POST', '/api/admin/upload')).toBe(true);
		expect(mayUseAdminApi({ blog: ['view'] }, 'POST', '/api/admin/upload')).toBe(false);
	});
});

describe('what a compounder starts with', () => {
	test('the first compounder from the server settings has every page except Finance, Messages, Settings (and Compounders); a compounder the doctor adds has none', async () => {
		const { seedCompounders } = await import('./server-store');
		const { addCompounder } = await import('./store');
		const { DASHBOARD_NAV } = await import('../dashboard/content');
		const [seed] = seedCompounders({});
		const added = addCompounder([], { name: 'New One', countryCode: '+880', phone: '1811223344', email: '' }, 1);
		if (!added.ok) throw new Error('not added');
		const closedFor = (permissions: Permissions) => DASHBOARD_NAV.map((item) => item.href).filter((href) => !mayOpenDashboardPath(permissions, href));
		expect(closedFor(seed!.permissions)).toEqual(['/dashboard/messages', '/dashboard/finance', '/dashboard/compounders', '/dashboard/settings']);
		// Only the overview stays open for a new compounder, until the doctor switches areas on.
		expect(added.value.permissions).toEqual({});
		expect(closedFor(added.value.permissions)).toEqual(DASHBOARD_NAV.map((item) => item.href).filter((href) => href !== '/dashboard'));
	});

	test("every page in the menu can be given, except Compounders, which stays the doctor's", async () => {
		const { FULL_ACCESS_PERMISSIONS } = await import('./store');
		const { DASHBOARD_NAV } = await import('../dashboard/content');
		const closed = DASHBOARD_NAV.map((item) => item.href).filter((href) => !mayOpenDashboardPath(FULL_ACCESS_PERMISSIONS, href));
		expect(closed).toEqual(['/dashboard/compounders']);
	});

	test('Messages and Settings open with their tick, and saving the settings needs Edit', () => {
		expect(mayOpenDashboardPath({ messages: ['view', 'manage'] }, '/dashboard/messages')).toBe(true);
		expect(mayOpenDashboardPath({ settings: ['view'] }, '/dashboard/settings')).toBe(true);
		expect(mayUseAdminApi({ settings: ['view'] }, 'PUT', '/api/admin/clinic')).toBe(false);
		expect(mayUseAdminApi({ settings: ['view', 'edit'] }, 'PUT', '/api/admin/clinic')).toBe(true);
		expect(mayUseAdminApi({ settings: ['view', 'edit'] }, 'PUT', '/api/admin/compounders')).toBe(false);
	});
});

describe('every part of the dashboard can be given to a compounder, and nothing is open without a tick', () => {
	// A page every signed-in compounder may open, and the one page that is never handed out.
	const OPEN = ['/dashboard', '/dashboard/restricted'];
	const pages = DASHBOARD_NAV.map((item) => item.href).filter((href) => !OPEN.includes(href));

	test('each menu page opens with the area ticked in full, and with nothing ticked it stays shut', () => {
		for (const href of pages.filter((item) => item !== '/dashboard/compounders')) {
			expect(mayOpenDashboardPath(FULL_ACCESS_PERMISSIONS, href), `${href} with everything ticked`).toBe(true);
			expect(mayOpenDashboardPath({}, href), `${href} with nothing ticked`).toBe(false);
		}
		for (const href of OPEN) expect(mayOpenDashboardPath({}, href), href).toBe(true);
	});

	test('the Compounders page is the doctor\'s only: never given, even with every box ticked', () => {
		expect(mayOpenDashboardPath(FULL_ACCESS_PERMISSIONS, '/dashboard/compounders')).toBe(false);
		expect(mayUseAdminApi(FULL_ACCESS_PERMISSIONS, 'PUT', '/api/admin/compounders')).toBe(false);
	});

	test('every kind of record the dashboard keeps belongs to an area a compounder can be given', () => {
		for (const config of ADMIN_CONFIGS) {
			expect(mayUseAdminApi(FULL_ACCESS_PERMISSIONS, 'GET', `/api/admin/${config.name}`), `${config.name} (read)`).toBe(true);
			expect(mayUseAdminApi({}, 'GET', `/api/admin/${config.name}`), `${config.name} with nothing ticked`).toBe(false);
		}
	});

	test('Patient Collections: a compounder can see and add a collection, never change or delete one, and cannot open the doctor\'s other money pages', () => {
		const given = { collections: ['view', 'add'] } as const;
		expect(mayOpenDashboardPath(given, '/dashboard/payments')).toBe(true);
		expect(mayUseAdminApi(given, 'GET', '/api/admin/payments')).toBe(true);
		expect(mayUseAdminApi(given, 'POST', '/api/admin/payments')).toBe(true);
		expect(mayUseAdminApi(given, 'PUT', '/api/admin/payments/pay-1')).toBe(false);
		expect(mayUseAdminApi(given, 'DELETE', '/api/admin/payments/pay-1')).toBe(false);
		expect(mayOpenDashboardPath(given, '/dashboard/finance')).toBe(false);
		expect(mayUseAdminApi(given, 'POST', '/api/admin/income')).toBe(false);
	});

	test('every area on the Compounders page opens something, except the one that has no page of its own yet (Document Management)', () => {
		const opensSomething = (id: string) => pages.some((href) => mayOpenDashboardPath({ [id]: ['view'] } as never, href)) || ADMIN_CONFIGS.some((config) => mayUseAdminApi({ [id]: ['view'] } as never, 'GET', `/api/admin/${config.name}`));
		const idle = PERMISSION_MODULES.map((module) => module.id).filter((id) => !opensSomething(id));
		expect(idle).toEqual(['documents']);
	});
});
