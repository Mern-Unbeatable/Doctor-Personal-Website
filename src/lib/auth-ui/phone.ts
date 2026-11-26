import { DEMO_NATIONAL_NUMBERS } from '../auth/fixed-numbers';

export interface CountryCode {
	/** Two-letter country code, unique in the list. */
	iso: string;
	/** Dialling code with the plus sign. */
	dial: string;
	name: string;
}

/** Bangladesh first: it is the default. */
export const COUNTRY_CODES: readonly CountryCode[] = [
	{ iso: 'BD', dial: '+880', name: 'Bangladesh' },
	{ iso: 'IN', dial: '+91', name: 'India' },
	{ iso: 'PK', dial: '+92', name: 'Pakistan' },
	{ iso: 'NP', dial: '+977', name: 'Nepal' },
	{ iso: 'AE', dial: '+971', name: 'United Arab Emirates' },
	{ iso: 'SA', dial: '+966', name: 'Saudi Arabia' },
	{ iso: 'MY', dial: '+60', name: 'Malaysia' },
	{ iso: 'SG', dial: '+65', name: 'Singapore' },
	{ iso: 'GB', dial: '+44', name: 'United Kingdom' },
	{ iso: 'US', dial: '+1', name: 'United States / Canada' },
];

export const DEFAULT_COUNTRY_CODE = COUNTRY_CODES[0]!.dial;

const BANGLADESH_DIAL = '+880';
/** A Bangladesh mobile number without its leading 0: 1, then 3 to 9, then eight more digits. The demonstration numbers
 * (1111111111, 2222222222, 3333333333) are let through as well. */
const BANGLADESH_MOBILE = /^1[3-9]\d{8}$/;
const MIN_DIGITS = 6;
const MAX_DIGITS = 12;

export type PhoneCheck = { ok: true; e164: string } | { ok: false; reason: 'empty' | 'invalid' };

/** Keeps only the digits, so spaces and dashes do not matter. */
export const sanitizePhoneInput = (raw: string): string => raw.replace(/\D/g, '');

const withoutLeadingZero = (digits: string): string => digits.replace(/^0+/, '');

function isPlausible(dial: string, national: string): boolean {
	if (dial === BANGLADESH_DIAL) return BANGLADESH_MOBILE.test(national) || DEMO_NATIONAL_NUMBERS.includes(national);
	return national.length >= MIN_DIGITS && national.length <= MAX_DIGITS;
}

export function validatePhone(dial: string, raw: string): PhoneCheck {
	const digits = sanitizePhoneInput(raw);
	if (digits === '') return { ok: false, reason: 'empty' };
	const national = withoutLeadingZero(digits);
	return isPlausible(dial, national) ? { ok: true, e164: `${dial}${national}` } : { ok: false, reason: 'invalid' };
}
