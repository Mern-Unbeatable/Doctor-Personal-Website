/**
 * The personal details of a patient. MOCK: kept in this browser only, per phone number, next to the profile picture;
 * nothing is sent to a server.
 */
export const GENDERS = ['female', 'male', 'other'] as const;
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

export type Gender = (typeof GENDERS)[number];
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export interface PatientProfile {
	fullName: string;
	email: string;
	/** Written as YYYY-MM-DD, or empty. */
	dateOfBirth: string;
	gender: Gender | '';
	bloodGroup: BloodGroup | '';
	address: string;
	emergencyName: string;
	emergencyPhone: string;
}

export const EMPTY_PROFILE: PatientProfile = {
	fullName: '',
	email: '',
	dateOfBirth: '',
	gender: '',
	bloodGroup: '',
	address: '',
	emergencyName: '',
	emergencyPhone: '',
};

export type ProfileProblem = 'email' | 'birth' | 'emergencyPhone';

const KEY_PREFIX = 'portal-profile:';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PHONE_DIGITS = 7;
const MAX_PHONE_DIGITS = 15;
const PHONE_CHARS = /^\+?[0-9\s-]+$/;

type Store = Pick<Storage, 'getItem' | 'setItem'>;

export const profileKey = (phone: string): string => `${KEY_PREFIX}${phone}`;

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const oneOf = <T extends string>(list: readonly T[], value: unknown): T | '' => list.find((item) => item === value) ?? '';

/** Whatever was saved, made safe: a missing or damaged value becomes an empty field. */
export function cleanProfile(value: unknown): PatientProfile {
	const raw = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	return {
		fullName: text(raw.fullName),
		email: text(raw.email),
		dateOfBirth: text(raw.dateOfBirth),
		gender: oneOf(GENDERS, raw.gender),
		bloodGroup: oneOf(BLOOD_GROUPS, raw.bloodGroup),
		address: text(raw.address),
		emergencyName: text(raw.emergencyName),
		emergencyPhone: text(raw.emergencyPhone),
	};
}

export function loadProfile(store: Store, phone: string): PatientProfile {
	try {
		const saved = store.getItem(profileKey(phone));
		return saved ? cleanProfile(JSON.parse(saved)) : { ...EMPTY_PROFILE };
	} catch {
		return { ...EMPTY_PROFILE };
	}
}

/** Returns false when the browser would not keep it; the details still show for this visit. */
export function saveProfile(store: Store, phone: string, profile: PatientProfile): boolean {
	try {
		store.setItem(profileKey(phone), JSON.stringify(cleanProfile(profile)));
		return true;
	} catch {
		return false;
	}
}

const isRealDate = (value: string): Date | null => {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
	const date = new Date(`${value}T00:00:00Z`);
	return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
};

/** The first thing wrong, or null. Every field may be left empty. */
export function profileProblem(profile: PatientProfile, now: Date): ProfileProblem | null {
	if (profile.email && !EMAIL.test(profile.email)) return 'email';
	if (profile.dateOfBirth) {
		const born = isRealDate(profile.dateOfBirth);
		if (!born || born.getTime() > now.getTime()) return 'birth';
	}
	if (profile.emergencyPhone) {
		const digits = profile.emergencyPhone.replace(/\D/g, '').length;
		if (!PHONE_CHARS.test(profile.emergencyPhone) || digits < MIN_PHONE_DIGITS || digits > MAX_PHONE_DIGITS) return 'emergencyPhone';
	}
	return null;
}

/** How many of the eight details are filled, for the "complete" bar. */
export const filledCount = (profile: PatientProfile): number => Object.values(profile).filter((value) => value !== '').length;
export const PROFILE_FIELD_COUNT = Object.keys(EMPTY_PROFILE).length;
