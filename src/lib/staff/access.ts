import type { Compounder } from './store';

export type StaffAccess = { state: 'ok'; compounder: Compounder } | { state: 'inactive'; compounder: Compounder } | { state: 'unknown' };

/** Who the phone number belongs to: a compounder the doctor added and left active, one who is switched off, or nobody. */
export function resolveStaff(list: readonly Compounder[], phone: string): StaffAccess {
	const compounder = list.find((item) => item.phone === phone);
	if (!compounder) return { state: 'unknown' };
	return compounder.active ? { state: 'ok', compounder } : { state: 'inactive', compounder };
}
