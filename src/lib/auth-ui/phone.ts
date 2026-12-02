import { DEMO_NATIONAL_NUMBERS } from '../auth/fixed-numbers';

export interface CountryCode {
	/** Two-letter country code, unique in the list. */
	iso: string;
	/** Dialling code with the plus sign. */
	dial: string;
	name: string;
	/** The fewest and the most digits of the number after the dialling code (without the 0 some countries dial first). */
	min: number;
	max: number;
}

/** Bangladesh first: it is the default. */
export const COUNTRY_CODES: readonly CountryCode[] = [
	{ iso: 'BD', dial: '+880', name: 'Bangladesh', min: 10, max: 10 },
	{ iso: 'IN', dial: '+91', name: 'India', min: 10, max: 10 },
	{ iso: 'PK', dial: '+92', name: 'Pakistan', min: 10, max: 10 },
	{ iso: 'NP', dial: '+977', name: 'Nepal', min: 10, max: 10 },
	{ iso: 'AE', dial: '+971', name: 'United Arab Emirates', min: 9, max: 9 },
	{ iso: 'SA', dial: '+966', name: 'Saudi Arabia', min: 9, max: 9 },
	{ iso: 'MY', dial: '+60', name: 'Malaysia', min: 9, max: 10 },
	{ iso: 'SG', dial: '+65', name: 'Singapore', min: 8, max: 8 },
	{ iso: 'GB', dial: '+44', name: 'United Kingdom', min: 10, max: 10 },
	{ iso: 'US', dial: '+1', name: 'United States / Canada', min: 10, max: 10 },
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

const countryOf = (dial: string): CountryCode | undefined => COUNTRY_CODES.find((country) => country.dial === dial);

/**
 * What can be typed in the number box of a country: digits only, and no more than the country's number has (one more
 * when the number starts with the 0 some countries dial first, which is dropped before it is saved). A country that
 * is not in the list keeps the general limit.
 */
export function limitPhoneInput(dial: string, raw: string): string {
	const digits = sanitizePhoneInput(raw);
	const country = countryOf(dial);
	const most = (country?.max ?? MAX_DIGITS) + (digits.startsWith('0') ? 1 : 0);
	return digits.slice(0, most);
}

function isPlausible(dial: string, national: string): boolean {
	if (dial === BANGLADESH_DIAL) return BANGLADESH_MOBILE.test(national) || DEMO_NATIONAL_NUMBERS.includes(national);
	const country = countryOf(dial);
	return national.length >= (country?.min ?? MIN_DIGITS) && national.length <= (country?.max ?? MAX_DIGITS);
}

export function validatePhone(dial: string, raw: string): PhoneCheck {
	const digits = sanitizePhoneInput(raw);
	if (digits === '') return { ok: false, reason: 'empty' };
	const national = withoutLeadingZero(digits);
	return isPlausible(dial, national) ? { ok: true, e164: `${dial}${national}` } : { ok: false, reason: 'invalid' };
}
