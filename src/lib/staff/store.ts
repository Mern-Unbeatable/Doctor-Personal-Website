import { validatePhone } from '../auth-ui/phone';
import { PERMISSION_MODULES, cleanPermissions, type Permissions } from './permissions';

/**
 * The compounders (the doctor's assistants) and what each may do. MOCK: kept in this browser only, so the doctor
 * dashboard and the compounder dashboard can be shown together before there is a server. The functions below never
 * change a list; they return a new one, so a server can take over later without touching the screens.
 */

export const COMPOUNDER_STORAGE_KEY = 'mock-compounders';

export interface Compounder {
	id: string;
	name: string;
	/** With the country code, for example +8801712345678. */
	phone: string;
	email: string;
	active: boolean;
	permissions: Permissions;
	createdAt: number;
}

export interface CompounderInput {
	name: string;
	countryCode: string;
	phone: string;
	email: string;
}

export interface StorageLike {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
}

export type CompounderErrors = Partial<Record<'name' | 'phone' | 'email', string>>;
export type CompounderResult = { ok: true; list: Compounder[]; value: Compounder } | { ok: false; errors: CompounderErrors };
type Validation = { ok: true; value: Pick<Compounder, 'name' | 'phone' | 'email'> } | { ok: false; errors: CompounderErrors };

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
	},
	{
		id: 'cmp-imran',
		name: 'Imran Hossain',
		phone: '+8801811000002',
		email: '',
		active: false,
		permissions: { appointments: ['view'] },
		createdAt: SAMPLE_CREATED_AT,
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
	return { ok: true, value: { name, phone: phone.e164, email } };
}

const newId = (): string => `cmp-${Math.random().toString(RADIX).slice(2, 2 + ID_RANDOM_LENGTH)}`;

export function addCompounder(list: readonly Compounder[], input: CompounderInput, now: number): CompounderResult {
	const checked = validateCompounder(input, list);
	if (!checked.ok) return checked;
	const value: Compounder = { id: newId(), ...checked.value, active: true, permissions: {}, createdAt: now };
	return { ok: true, list: [...list, value], value };
}

/** A number added in the demonstration gets every area the doctor can give, with every action. The doctor can take any of it away. */
export const DEMO_STARTER_PERMISSIONS: Permissions = Object.fromEntries(PERMISSION_MODULES.map((module) => [module.id, [...module.actions]]));

/** A demo compounder saved before the access was widened gets the full demo access too. */
export function upgradeDemoCompounders(list: readonly Compounder[]): Compounder[] {
	return list.map((item) => (item.name === DEMO_NAME ? { ...item, permissions: cleanPermissions(DEMO_STARTER_PERMISSIONS) } : item));
}
const DEMO_NAME = 'Demo compounder';

const E164_PATTERN = /^\+\d{8,15}$/;

/** DEMONSTRATION ONLY: adds the number the person signed in with as an active compounder with a small starter access. */
export function registerDemoCompounder(list: readonly Compounder[], phoneE164: string, now: number): CompounderResult {
	if (!E164_PATTERN.test(phoneE164)) return { ok: false, errors: { phone: 'This phone number does not look right.' } };
	if (list.some((item) => item.phone === phoneE164)) return { ok: false, errors: { phone: 'This phone number is already used.' } };
	const value: Compounder = { id: newId(), name: DEMO_NAME, phone: phoneE164, email: '', active: true, permissions: cleanPermissions(DEMO_STARTER_PERMISSIONS), createdAt: now };
	return { ok: true, list: [...list, value], value };
}

export function updateCompounder(list: readonly Compounder[], id: string, input: CompounderInput): CompounderResult {
	const checked = validateCompounder(input, list, id);
	if (!checked.ok) return checked;
	const current = list.find((item) => item.id === id);
	if (!current) return { ok: false, errors: { name: 'This compounder no longer exists.' } };
	const value = { ...current, ...checked.value };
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

/** The saved list, or the examples when nothing usable is saved. An empty saved list stays empty. */
export function loadCompounders(storage: StorageLike): Compounder[] {
	try {
		const text = storage.getItem(COMPOUNDER_STORAGE_KEY);
		if (text === null) return [...SAMPLE_COMPOUNDERS];
		const parsed: unknown = JSON.parse(text);
		if (!Array.isArray(parsed) || !parsed.every(isCompounder)) return [...SAMPLE_COMPOUNDERS];
		return parsed.map((item) => ({ ...item, email: item.email ?? '', createdAt: item.createdAt ?? 0, permissions: cleanPermissions(item.permissions) }));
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
