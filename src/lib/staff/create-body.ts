import type { CompounderErrors } from './store';

/** What POST and PATCH /api/compounders take. `chamberId: null` clears the chamber. */
export interface CompounderCreateBody {
	fullName: string;
	phone: string;
	email: string;
	chamberId?: string | null;
}

/**
 * Name, phone, email and chamber for a compounder.
 * A Bangladesh number is sent the way the backend stores it (017…), not with +880.
 * An empty chamber is sent as null, which clears it.
 */
export function compounderCreateBody(value: { name: string; phone: string; email: string; countryCode: string; chamberId?: string | null }): CompounderCreateBody {
	const dial = value.countryCode;
	const phone = dial === '+880' && value.phone.startsWith(dial) ? `0${value.phone.slice(dial.length)}` : value.phone;
	const chamberId = value.chamberId?.trim() || null;
	return { fullName: value.name.trim(), phone, email: value.email.trim(), chamberId };
}

const textOf = (value: unknown): string => (Array.isArray(value) ? String(value[0] ?? '') : typeof value === 'string' ? value : '');

/** Puts a refused create onto the name, phone or email line. */
export function compounderApiErrors(data: Record<string, unknown>, message: string): CompounderErrors {
	const errors: CompounderErrors = {};
	const raw = data.errors;
	if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
		const bag = raw as Record<string, unknown>;
		const name = textOf(bag.fullName ?? bag.name);
		const phone = textOf(bag.phone);
		const email = textOf(bag.email);
		if (name) errors.name = name;
		if (phone) errors.phone = phone;
		if (email) errors.email = email;
	}
	if (!errors.name && !errors.phone && !errors.email && message) {
		if (/phone/i.test(message)) errors.phone = message;
		else if (/email/i.test(message)) errors.email = message;
		else if (/name/i.test(message)) errors.name = message;
	}
	return errors;
}
