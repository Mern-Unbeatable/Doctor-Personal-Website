/**
 * What the doctor can hand out to a compounder. A permission is an action on a module (view a blog, publish a blog...).
 * Everything starts closed. The rules here are the only place that decides what a permission set means.
 */

export const PERMISSION_ACTIONS = ['view', 'create', 'add', 'edit', 'update', 'delete', 'publish', 'manage'] as const;
export type ActionId = (typeof PERMISSION_ACTIONS)[number];

export interface ModuleDef {
	id: string;
	/** The actions that make sense for this module. Viewing always comes first. */
	actions: readonly ActionId[];
}

export const PERMISSION_MODULES = [
	{ id: 'appointments', actions: ['view', 'create', 'edit', 'delete', 'manage'] },
	{ id: 'patients', actions: ['view', 'add', 'edit', 'delete'] },
	{ id: 'blog', actions: ['view', 'create', 'edit', 'delete', 'publish'] },
	{ id: 'about', actions: ['view', 'edit', 'update', 'publish'] },
	{ id: 'faq', actions: ['view', 'add', 'edit', 'delete', 'publish'] },
	{ id: 'website', actions: ['view', 'create', 'edit', 'update', 'delete', 'publish'] },
	{ id: 'packages', actions: ['view', 'add', 'edit', 'update', 'delete', 'publish'] },
	{ id: 'fees', actions: ['view', 'update', 'manage'] },
	{ id: 'documents', actions: ['view', 'add', 'delete', 'manage'] },
	{ id: 'chambers', actions: ['view', 'add', 'edit', 'delete', 'manage'] },
	{ id: 'reviews', actions: ['view', 'add', 'edit', 'delete', 'publish'] },
	// The payments a compounder collects from patients, for the hospital the doctor gave them. A compounder can see and add, never change or delete.
	{ id: 'collections', actions: ['view', 'add'] },
	// Finance (the income book and its figures).
	{ id: 'finance', actions: ['view', 'add', 'edit', 'delete'] },
	// Messages with patients (reading and answering the chats).
	{ id: 'messages', actions: ['view', 'manage'] },
	// The clinic settings: contact details, hours, booking table, online fee, social links. Not the doctor's login.
	{ id: 'settings', actions: ['view', 'edit'] },
] as const satisfies readonly ModuleDef[];

export type ModuleId = (typeof PERMISSION_MODULES)[number]['id'];

/**
 * The doctor's own areas: never part of the list above, so they can never be handed out. Only the doctor manages
 * compounders and gives permissions, and the doctor's login is never shared.
 */
export const ADMIN_ONLY_AREAS = ['compounders', 'account'] as const;

export const isAdminOnly = (area: string): boolean => (ADMIN_ONLY_AREAS as readonly string[]).includes(area);

export type Permissions = Partial<Record<ModuleId, readonly ActionId[]>>;

const moduleOf = (id: string): ModuleDef | undefined => PERMISSION_MODULES.find((module) => module.id === id);

export const can = (permissions: Permissions, module: ModuleId, action: ActionId): boolean => permissions[module]?.includes(action) ?? false;

/** Keeps the actions the module offers, in its own order, and makes sure viewing comes with any other action. */
function tidy(module: ModuleDef, actions: readonly ActionId[]): readonly ActionId[] {
	const wanted = module.actions.filter((action) => actions.includes(action));
	return wanted.length > 0 && !wanted.includes('view') ? ['view', ...wanted] : wanted;
}

function withModule(permissions: Permissions, module: ModuleDef, actions: readonly ActionId[]): Permissions {
	const { [module.id as ModuleId]: _removed, ...rest } = permissions;
	const kept = tidy(module, actions);
	return kept.length > 0 ? { ...rest, [module.id]: kept } : rest;
}

/** Turns one action on or off. Any action brings viewing with it; taking viewing away clears the module. */
export function setAction(permissions: Permissions, module: ModuleId, action: ActionId, on: boolean): Permissions {
	const definition = moduleOf(module);
	if (!definition || !definition.actions.includes(action)) return permissions;
	if (!on && action === 'view') return withModule(permissions, definition, []);
	const current = permissions[module] ?? [];
	return withModule(permissions, definition, on ? [...current, action] : current.filter((item) => item !== action));
}

/** The whole module on (every action it offers) or off. This is what the doctor's dashboard does with one tick. */
export function setModule(permissions: Permissions, module: ModuleId, on: boolean): Permissions {
	const definition = moduleOf(module);
	if (!definition) return permissions;
	return withModule(permissions, definition, on ? definition.actions : []);
}

/** True when the module is open with every action it offers. Older saved lists may open only some of them. */
export function hasFullAccess(permissions: Permissions, module: ModuleId): boolean {
	const definition = moduleOf(module);
	return definition !== undefined && definition.actions.every((action) => can(permissions, module, action));
}

/** The modules a compounder can open, in the order of the catalogue. */
export const accessibleModules = (permissions: Permissions): ModuleId[] => PERMISSION_MODULES.filter((module) => can(permissions, module.id, 'view')).map((module) => module.id);

/** Drops anything that is not a real module, a real action, or an action the module does not offer. */
export function cleanPermissions(input: unknown): Permissions {
	if (typeof input !== 'object' || input === null) return {};
	let result: Permissions = {};
	for (const module of PERMISSION_MODULES) {
		const raw = (input as Record<string, unknown>)[module.id];
		if (!Array.isArray(raw)) continue;
		result = withModule(result, module, raw.filter((action): action is ActionId => (PERMISSION_ACTIONS as readonly unknown[]).includes(action)));
	}
	return result;
}
