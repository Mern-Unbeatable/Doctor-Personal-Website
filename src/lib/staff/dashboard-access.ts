import { can, PERMISSION_MODULES, type ActionId, type ModuleId, type Permissions } from './permissions';

/**
 * What a compounder may open in the doctor dashboard and may save through its API. The doctor's account is never
 * checked here: it may do everything. A compounder gets exactly what the doctor ticked on the Compounders page, and
 * never the Compounders page or the doctor's login. Every area starts closed until the doctor ticks it.
 */

const DASHBOARD_PREFIX = '/dashboard';
const API_PREFIX = '/api/admin';

/** The permission area behind each dashboard page. Several areas means any of them is enough to open the page. */
const AREAS: Readonly<Record<string, readonly ModuleId[]>> = {
	appointments: ['appointments'],
	about: ['about'],
	patients: ['patients'],
	'patient-care': ['patients'],
	notifications: ['patients'],
	blog: ['blog'],
	// The health videos under the Blog page are part of the Blog permission.
	videos: ['blog'],
	'case-studies': ['website'],
	services: ['website'],
	expertise: ['website'],
	fees: ['packages', 'fees'],
	chambers: ['chambers'],
	// The hospital charge of a chamber (kept on this website; the chamber itself is on the backend).
	'chamber-charges': ['chambers'],
	reviews: ['reviews'],
	faq: ['faq'],
	// The payments a compounder records from patients.
	payments: ['collections'],
	// The Finance page and the income book behind it.
	finance: ['finance'],
	income: ['finance'],
	messages: ['messages'],
	// The Settings page saves the clinic settings.
	settings: ['settings'],
	clinic: ['settings'],
};

/** Pages every signed-in compounder may open. */
const OPEN_PAGES: readonly string[] = ['', 'restricted'];

/** The actions that count as saving something new, or changing something. */
const CREATE_ACTIONS: readonly ActionId[] = ['create', 'add'];
const CHANGE_ACTIONS: readonly ActionId[] = ['edit', 'update'];
const DELETE_ACTIONS: readonly ActionId[] = ['delete'];

const segmentsAfter = (pathname: string, prefix: string): string[] | null => {
	if (pathname !== prefix && !pathname.startsWith(`${prefix}/`)) return null;
	return pathname.slice(prefix.length).split('/').filter(Boolean);
};

const anyAction = (permissions: Permissions, areas: readonly ModuleId[], actions: readonly ActionId[]): boolean =>
	areas.some((area) => actions.some((action) => can(permissions, area, action)));

/** Can a compounder with these permissions open this dashboard page? */
export function mayOpenDashboardPath(permissions: Permissions, pathname: string): boolean {
	const parts = segmentsAfter(pathname, DASHBOARD_PREFIX);
	if (!parts) return false;
	const page = parts[0] ?? '';
	if (OPEN_PAGES.includes(page)) return true;
	const areas = AREAS[page];
	return areas ? anyAction(permissions, areas, ['view']) : false;
}

/** Can a compounder with these permissions make this request to the dashboard API? */
export function mayUseAdminApi(permissions: Permissions, method: string, pathname: string): boolean {
	const parts = segmentsAfter(pathname, API_PREFIX);
	if (!parts || parts.length === 0) return false;
	const [collection, id] = parts as [string, string | undefined];
	const verb = method.toUpperCase();

	if (collection === 'upload') return PERMISSION_MODULES.some((module) => anyAction(permissions, [module.id], [...CREATE_ACTIONS, ...CHANGE_ACTIONS]));
	const areas = AREAS[collection];
	if (!areas) return false;
	if (verb === 'GET') return anyAction(permissions, areas, ['view']);
	if (verb === 'DELETE') return anyAction(permissions, areas, DELETE_ACTIONS);
	if (verb === 'PUT') return anyAction(permissions, areas, CHANGE_ACTIONS);
	// POST on the collection creates; POST on one record (the arrows) changes the order.
	if (verb === 'POST') return anyAction(permissions, areas, id === undefined ? CREATE_ACTIONS : CHANGE_ACTIONS);
	return false;
}
