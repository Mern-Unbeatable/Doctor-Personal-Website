export const OTP_LENGTH = 6;
/** Seconds the Resend button stays locked after a code is sent. */
export const RESEND_COOLDOWN_SECONDS = 30;

const NOT_DIGIT = /\D/g;

export const emptyOtp = (): string[] => Array<string>(OTP_LENGTH).fill('');

/** Puts one digit in a box. Letters leave it empty; if several characters arrive, the last one is kept. */
export function setOtpDigit(digits: readonly string[], index: number, value: string): string[] {
	const next = [...digits];
	next[index] = value.replace(NOT_DIGIT, '').slice(-1);
	return next;
}

/** Turns pasted text into the boxes (extra digits are dropped). */
export function otpFromPaste(text: string): string[] {
	const typed = text.replace(NOT_DIGIT, '').slice(0, OTP_LENGTH).split('');
	return [...typed, ...emptyOtp().slice(typed.length)];
}

export const isOtpComplete = (digits: readonly string[]): boolean => digits.length === OTP_LENGTH && digits.every((digit) => digit !== '');

/** A box takes two characters so a new digit can be typed over an old one; the last character wins (see setOtpDigit). */
export const OTP_BOX_MAX_LENGTH = 2;

/** The typed code is only checked for length here: whether it is right is the backend's answer. */
export type OtpProblem = 'incomplete';
