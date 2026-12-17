import type { CompounderRecord } from '../api/backend';
import { can, setModule, type ModuleId, type Permissions } from './permissions';
import { PERMISSIONS_VERSION, type Compounder } from './store';

/**
 * The 14 switches the backend stores. One switch is one area, on or off (`allowed`).
 * Clinic Settings is on the form and is not in this list.
 */
export const COMPOUNDER_AREAS: readonly (readonly [ModuleId, string])[] = [
	['appointments', 'APPOINTMENTS'],
	['patients', 'PATIENTS'],
	['collections', 'COLLECTIONS'],
	['documents', 'DOCUMENTS'],
	['messages', 'MESSAGES'],
	['finance', 'FINANCE'],
	['blog', 'BLOG'],
	['about', 'ABOUT'],
	['website', 'WEBSITE'],
	['packages', 'PACKAGES'],
	['fees', 'CONSULTATION_FEES'],
	['chambers', 'CHAMBERS'],
	['reviews', 'REVIEWS'],
	['faq', 'FAQ'],
];

const moduleByArea = new Map(COMPOUNDER_AREAS.map(([id, area]) => [area, id]));

/** A Bangladesh number from the backend (017…) shown with the country code (+880…). */
export function displayPhone(phone: string, countryCode?: string): string {
	if (phone.startsWith('+')) return phone;
	const dial = countryCode ?? '';
	if (dial && phone.startsWith(dial)) return phone;
	if (dial === '+880' && phone.startsWith('0')) return `${dial}${phone.slice(1)}`;
	return dial ? `${dial}${phone}` : phone;
}

const tail = (phone: string): string => phone.replace(/\D/g, '').slice(-10);

/** Same mobile number, whether it is stored as 017… or +88017…. */
export function sameCompounderPhone(left: string, right: string): boolean {
	const a = tail(left);
	const b = tail(right);
	return a.length >= 10 && a === b;
}

export const isActiveStatus = (status: unknown): boolean => String(status ?? 'active').toLowerCase() !== 'inactive';

/** The Save body: every area the backend knows, on or off. Clinic Settings is left out. */
export function permissionPayload(permissions: Permissions): { area: string; allowed: boolean }[] {
	return COMPOUNDER_AREAS.map(([id, area]) => ({ area, allowed: can(permissions, id, 'view') }));
}

/** Switches from the backend. `null` when this answer has no permission list. */
export function permissionsFromApi(record: { permissions?: unknown }): Permissions | null {
	const raw = record.permissions;
	if (!Array.isArray(raw)) return null;
	let permissions: Permissions = {};
	for (const item of raw) {
		if (!item || typeof item !== 'object') continue;
		const area = (item as { area?: unknown }).area;
		const allowed = (item as { allowed?: unknown }).allowed === true;
		const id = typeof area === 'string' ? moduleByArea.get(area) : undefined;
		if (!id) continue;
		permissions = setModule(permissions, id, allowed);
	}
	return permissions;
}

/** One row from the backend, including the chamber when one is assigned. */
export function compounderFromApi(record: CompounderRecord): Compounder {
	return {
		id: record.id,
		apiId: record.id,
		name: record.fullName ?? '',
		phone: displayPhone(record.phone ?? '', record.countryCode),
		email: record.email ?? '',
		active: isActiveStatus(record.status),
		permissions: permissionsFromApi(record) ?? {},
		createdAt: record.createdAt ? Date.parse(record.createdAt) || Date.now() : Date.now(),
		permissionsVersion: PERMISSIONS_VERSION,
		...(record.chamberId ? { chamberId: record.chamberId } : {}),
	};
}

/**
 * Keeps the people already on the page, and remembers the backend id when the phone matches.
 * A backend person who is not on the page yet is added.
 */
export function attachApiIds(local: readonly Compounder[], records: readonly CompounderRecord[]): Compounder[] {
	const used = new Set<string>();
	const merged = local.map((item) => {
		const found = records.find((record) => record.id === item.id || record.id === item.apiId || sameCompounderPhone(displayPhone(record.phone ?? '', record.countryCode), item.phone));
		if (!found) return item;
		used.add(found.id);
		const permissions = permissionsFromApi(found);
		const chamberId = 'chamberId' in found ? found.chamberId || undefined : item.chamberId;
		const { chamberId: _previous, ...kept } = item;
		return {
			...kept,
			apiId: found.id,
			active: isActiveStatus(found.status),
			...(permissions ? { permissions } : {}),
			...(chamberId ? { chamberId } : {}),
		};
	});
	for (const record of records) {
		if (!used.has(record.id)) merged.push(compounderFromApi(record));
	}
	return merged;
}
