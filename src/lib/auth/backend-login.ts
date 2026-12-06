import type { Compounder } from '../staff/store';
import { resolveStaff } from '../staff/access';

/** Who the website lets in, or why not. */
export type BackendLoginResult = { ok: true; role: 'admin' | 'compounder' | 'patient'; email: string; phone: string } | { ok: false; reason: 'unregistered' | 'inactive' };

/** What the backend says about the person who signed in with it (GET /api/auth/profile). */
export interface BackendIdentity {
	role: string;
	phone: string;
	name: string;
}

/**
 * The backend decides WHO someone is (it checked the number and the code). The website still decides what the dashboard
 * shows, because the compounders and what they may do are kept here:
 * - the doctor opens the doctor dashboard;
 * - a compounder opens the dashboard with the permissions of the compounder the doctor added with that number. A backend
 *   compounder the doctor has not added here yet gets the first active compounder's permissions (the way the demonstration
 *   numbers stand for the first compounder); with no compounder at all, nothing opens;
 * - a patient opens the patient dashboard under their own number.
 */
export function resolveBackendLogin(identity: BackendIdentity, compounders: readonly Compounder[]): BackendLoginResult {
	const role = identity.role.toUpperCase();
	if (role === 'DOCTOR') return { ok: true, role: 'admin', email: identity.phone, phone: identity.phone };
	if (role === 'PATIENT') return { ok: true, role: 'patient', email: '', phone: identity.phone };
	if (role === 'COMPOUNDER') {
		const own = resolveStaff(compounders, identity.phone);
		if (own.state === 'inactive') return { ok: false, reason: 'inactive' };
		const staff = own.state === 'ok' ? own.compounder : (compounders.find((item) => item.id === 'cmp-main' && item.active) ?? compounders.find((item) => item.active));
		if (!staff) return { ok: false, reason: 'unregistered' };
		return { ok: true, role: 'compounder', email: staff.email || staff.phone, phone: staff.phone };
	}
	return { ok: false, reason: 'unregistered' };
}
