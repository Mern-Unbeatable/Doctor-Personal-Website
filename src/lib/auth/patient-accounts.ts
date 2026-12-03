/**
 * The patients who signed up on the website. A patient signs up once with a name and a mobile number (checked with a
 * code); after that the same number just logs in. The doctor and the compounders are never listed here: they are added
 * by the server settings and by the doctor.
 */

export interface PatientAccount {
	id: string;
	name: string;
	/** The number with its country code, for example +8801712345678. */
	phone: string;
	createdAt: number;
}

export const MIN_NAME_LENGTH = 2;
export const MAX_NAME_LENGTH = 80;

const digitsOf = (phone: string): string => phone.replace(/\D/g, '');

/** A phone number as it is kept: a plus sign and digits only. */
export const normalizePhone = (phone: string): string => `+${digitsOf(phone)}`;

/** A name with extra spaces taken out. */
export const cleanName = (name: string): string => name.replace(/\s+/g, ' ').trim();

export type NameCheck = { ok: true; name: string } | { ok: false; reason: 'empty' | 'short' | 'long' | 'invalid' };

/** A name has letters in it (any language) and may have spaces, dots, dashes and apostrophes. No digits or symbols. */
export function checkName(raw: unknown): NameCheck {
	const name = typeof raw === 'string' ? cleanName(raw) : '';
	if (name === '') return { ok: false, reason: 'empty' };
	if (name.length < MIN_NAME_LENGTH) return { ok: false, reason: 'short' };
	if (name.length > MAX_NAME_LENGTH) return { ok: false, reason: 'long' };
	if (!/^[\p{L}\p{M}][\p{L}\p{M}\s.'’-]*$/u.test(name)) return { ok: false, reason: 'invalid' };
	return { ok: true, name };
}

/** Is this the number of one of the accounts? Written any way: the digits are compared. */
export const findAccount = (list: readonly PatientAccount[], phone: string): PatientAccount | undefined => {
	const digits = digitsOf(phone);
	return digits === '' ? undefined : list.find((account) => digitsOf(account.phone) === digits);
};

/** The saved list, made safe: anything that is not a proper account is dropped. Null when the value is not a list. */
export function parsePatientAccounts(value: unknown): PatientAccount[] | null {
	if (!Array.isArray(value)) return null;
	const accounts: PatientAccount[] = [];
	for (const item of value as Partial<PatientAccount>[]) {
		if (!item || typeof item.id !== 'string' || typeof item.name !== 'string' || typeof item.phone !== 'string') continue;
		if (digitsOf(item.phone) === '' || findAccount(accounts, item.phone)) continue;
		accounts.push({ id: item.id, name: item.name, phone: normalizePhone(item.phone), createdAt: typeof item.createdAt === 'number' ? item.createdAt : 0 });
	}
	return accounts;
}

export const newAccount = (name: string, phone: string, now: number): PatientAccount => ({
	id: `pa-${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
	name,
	phone: normalizePhone(phone),
	createdAt: now,
});
