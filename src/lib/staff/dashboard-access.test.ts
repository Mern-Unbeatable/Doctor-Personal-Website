import { describe, expect, test } from 'vitest';
import { mayOpenDashboardPath, mayUseAdminApi } from './dashboard-access';
import type { Permissions } from './permissions';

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
