import { validatePhone } from '../auth-ui/phone';
import { PERMISSION_MODULES, cleanPermissions, type ModuleId, type Permissions } from './permissions';

/**
 * The compounders (the doctor's assistants) and what each may do. MOCK: kept in this browser only, so the doctor
 * dashboard and the compounder dashboard can be shown together before there is a server. The functions below never
 * change a list; they return a new one, so a server can take over later without touching the screens.
 */

export const COMPOUNDER_STORAGE_KEY = 'mock-compounders';

/** The version of the list of areas. Bump it when an area is added, and name the new area in NEW_AREAS. */
export const PERMISSIONS_VERSION = 2;

export interface Compounder {
	id: string;
	name: string;
	/** With the country code, for example +8801712345678. */
	phone: string;
	email: string;
	active: boolean;
	permissions: Permissions;
	createdAt: number;
	/** The chamber (hospital) this compounder records collections for. Without one they cannot record any. */
	chamberId?: string;
	/** Which areas the doctor could tick when this compounder was last saved. An older list is given the areas added since (see parseCompounders). */
	permissionsVersion?: number;
	/** The id the backend uses, when this row was also saved there. */
	apiId?: string;
}

export interface CompounderInput {
	name: string;
	countryCode: string;
	phone: string;
	email: string;
	/** The chamber (hospital) the compounder is assigned to; empty for none. */
	chamberId?: string;
}

export interface StorageLike {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
}

export type CompounderErrors = Partial<Record<'name' | 'phone' | 'email', string>>;
export type CompounderResult = { ok: true; list: Compounder[]; value: Compounder } | { ok: false; errors: CompounderErrors };
type Validation = { ok: true; value: Pick<Compounder, 'name' | 'phone' | 'email' | 'chamberId'> } | { ok: false; errors: CompounderErrors };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_RANDOM_LENGTH = 6;
const RADIX = 36;

/** Fixed sample time (a day in 2026), so the examples are the same every time. */
const SAMPLE_CREATED_AT = Date.UTC(2026, 0, 15);

export const SAMPLE_COMPOUNDERS: readonly Compounder[] = [
	{
		id: 'cmp-nadia',
		name: 'Nadia Rahman',
		phone: '+8801711000001',
		email: 'nadia@example.com',
		active: true,
		permissions: { appointments: ['view', 'create', 'edit'], patients: ['view'], blog: ['view', 'create', 'edit'], faq: ['view', 'edit'] },
		createdAt: SAMPLE_CREATED_AT,
		permissionsVersion: PERMISSIONS_VERSION,
	},
	{
		id: 'cmp-imran',
		name: 'Imran Hossain',
		phone: '+8801811000002',
		email: '',
		active: false,
		permissions: { appointments: ['view'] },
		createdAt: SAMPLE_CREATED_AT,
		permissionsVersion: PERMISSIONS_VERSION,
	},
];

/** What is wrong with the details, or the cleaned details. `selfId` lets a compounder keep their own phone number. */
export function validateCompounder(input: CompounderInput, others: readonly Compounder[], selfId?: string): Validation {
	const errors: CompounderErrors = {};
	const name = input.name.trim();
	const email = input.email.trim();
	if (!name) errors.name = 'Please enter a name.';

	const phone = validatePhone(input.countryCode, input.phone);
	if (!phone.ok) errors.phone = phone.reason === 'empty' ? 'Please enter a phone number.' : 'This phone number does not look right.';
	else if (others.some((other) => other.id !== selfId && other.phone === phone.e164)) errors.phone = 'This phone number is already used.';

	if (email && !EMAIL_PATTERN.test(email)) errors.email = 'Please enter a valid email address.';
	if (Object.keys(errors).length > 0 || !phone.ok) return { ok: false, errors };
	const chamberId = input.chamberId?.trim() || undefined;
	return { ok: true, value: { name, phone: phone.e164, email, ...(chamberId ? { chamberId } : {}) } };
}

const newId = (): string => `cmp-${Math.random().toString(RADIX).slice(2, 2 + ID_RANDOM_LENGTH)}`;

/** A new compounder starts with every area closed: the doctor ticks what they may use (or presses Select all). */
export function addCompounder(list: readonly Compounder[], input: CompounderInput, now: number): CompounderResult {
	const checked = validateCompounder(input, list);
	if (!checked.ok) return checked;
	const value: Compounder = { id: newId(), ...checked.value, active: true, permissions: {}, createdAt: now, permissionsVersion: PERMISSIONS_VERSION };
	return { ok: true, list: [...list, value], value };
}

/** Every area the doctor can give, with every action (what ticking all the boxes gives). */
export const FULL_ACCESS_PERMISSIONS: Permissions = Object.fromEntries(PERMISSION_MODULES.map((module) => [module.id, [...module.actions]]));

/** Areas that stay unticked until the doctor ticks them. */
export const OFF_BY_DEFAULT: readonly string[] = ['finance', 'messages', 'settings'];

/** The areas the first compounder (from the server settings) starts with: every area in full, except Finance, Messages and Clinic Settings. A compounder the doctor adds starts with none. */
export const DEFAULT_PERMISSIONS: Permissions = Object.fromEntries(Object.entries(FULL_ACCESS_PERMISSIONS).filter(([id]) => !OFF_BY_DEFAULT.includes(id)));

/** The areas added after version 1 (the first list), by the version that added them. */
const NEW_AREAS: Readonly<Record<number, readonly ModuleId[]>> = { 2: ['collections'] };

/**
 * A compounder saved before an area existed gets that area the way a new compounder would: open, unless it is one of the
 * areas that start closed. It happens once (the compounder then carries the new version), so a doctor who unticks it
 * afterwards is never overridden.
 */
function withNewAreas(item: Compounder): Compounder {
	const from = item.permissionsVersion ?? 1;
	if (from >= PERMISSIONS_VERSION) return item;
	const permissions: Permissions = { ...item.permissions };
	for (const [version, areas] of Object.entries(NEW_AREAS)) {
		if (Number(version) <= from) continue;
		for (const area of areas) if (!OFF_BY_DEFAULT.includes(area) && !permissions[area] && DEFAULT_PERMISSIONS[area]) permissions[area] = DEFAULT_PERMISSIONS[area];
	}
	return { ...item, permissions, permissionsVersion: PERMISSIONS_VERSION };
}

export function updateCompounder(list: readonly Compounder[], id: string, input: CompounderInput): CompounderResult {
	const checked = validateCompounder(input, list, id);
	if (!checked.ok) return checked;
	const current = list.find((item) => item.id === id);
	if (!current) return { ok: false, errors: { name: 'This compounder no longer exists.' } };
	// The details form always sends the hospital: an empty choice takes the hospital away.
	const { chamberId: _old, ...rest } = current;
	const value = { ...rest, ...checked.value };
	return { ok: true, list: list.map((item) => (item.id === id ? value : item)), value };
}

const change = (list: readonly Compounder[], id: string, patch: Partial<Compounder>): Compounder[] => list.map((item) => (item.id === id ? { ...item, ...patch } : item));

export const setCompounderActive = (list: readonly Compounder[], id: string, active: boolean): Compounder[] => change(list, id, { active });

export const setCompounderPermissions = (list: readonly Compounder[], id: string, permissions: Permissions): Compounder[] =>
	change(list, id, { permissions: cleanPermissions(permissions) });

function isCompounder(value: unknown): value is Compounder {
	const item = value as Partial<Compounder> | null;
	return !!item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.phone === 'string' && typeof item.active === 'boolean';
}

/** The list when it is a well-formed list of compounders, otherwise null. Missing optional fields are filled in. */
export function parseCompounders(value: unknown): Compounder[] | null {
	if (!Array.isArray(value) || !value.every(isCompounder)) return null;
	return value.map((item) => withNewAreas({ ...item, email: item.email ?? '', createdAt: item.createdAt ?? 0, permissions: cleanPermissions(item.permissions) }));
}

/** The saved list, or the examples when nothing usable is saved. An empty saved list stays empty. */
export function loadCompounders(storage: StorageLike): Compounder[] {
	try {
		const text = storage.getItem(COMPOUNDER_STORAGE_KEY);
		if (text === null) return [...SAMPLE_COMPOUNDERS];
		return parseCompounders(JSON.parse(text)) ?? [...SAMPLE_COMPOUNDERS];
	} catch {
		return [...SAMPLE_COMPOUNDERS];
	}
}

export function saveCompounders(storage: StorageLike, list: readonly Compounder[]): void {
	try {
		storage.setItem(COMPOUNDER_STORAGE_KEY, JSON.stringify(list));
	} catch {
		/* storage full or blocked: the list simply is not remembered */
	}
}
