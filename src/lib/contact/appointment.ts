import { validatePhone } from '../auth-ui/phone';

/** Appointment-request validation and mailto delivery (no backend required). */

export type AppointmentRequest = {
	name: string;
	email: string;
	phone: string;
	date: string;
	service: string;
	message: string;
	/** The chamber (or "online") and the appointment time the visitor picked, when the booking steps were used. */
	chamber?: string;
	time?: string;
};

export type AppointmentField = keyof AppointmentRequest;
export type AppointmentErrors = Partial<Record<AppointmentField, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A phone number: an optional +, then 6 to 15 digits that may be spaced or joined with dashes, dots or brackets. */
const PHONE_PATTERN = /^\+?[\d\s().-]+$/;
const MIN_PHONE_DIGITS = 6;
const MAX_PHONE_DIGITS = 15;

export function isPhoneNumber(value: string): boolean {
	const digits = value.replace(/\D/g, '').length;
	return PHONE_PATTERN.test(value.trim()) && digits >= MIN_PHONE_DIGITS && digits <= MAX_PHONE_DIGITS;
}

export type ValidationMessages = { name: string; email: string; emailInvalid: string; phone: string; phoneInvalid: string; service: string };

const ENGLISH_MESSAGES: ValidationMessages = {
	name: 'Please enter your name.',
	email: 'Please enter your email.',
	emailInvalid: 'Please enter a valid email address.',
	phone: 'Please enter your phone number.',
	phoneInvalid: 'Please enter a valid phone number.',
	service: 'Please choose a service.',
};

/**
 * `messages` lets the form show the errors in the visitor's language. The short contact form needs a phone number
 * (`requirePhone`); the booking form takes one if the visitor gives it, and checks it then.
 */
export function validateAppointment(request: AppointmentRequest, messages: ValidationMessages = ENGLISH_MESSAGES, requirePhone = false): AppointmentErrors {
	const errors: AppointmentErrors = {};
	if (!request.name.trim()) errors.name = messages.name;
	if (!request.email.trim()) errors.email = messages.email;
	else if (!EMAIL_PATTERN.test(request.email.trim())) errors.email = messages.emailInvalid;
	if (!request.phone.trim()) {
		if (requirePhone) errors.phone = messages.phone;
	} else if (!isPhoneNumber(request.phone)) errors.phone = messages.phoneInvalid;
	if (!request.service) errors.service = messages.service;
	return errors;
}

/**
 * The phone number as the form sends it: the country code, then the number typed beside it without its leading 0
 * ("+880 1712345678"). Nothing typed is no number at all. `problem` says the typed number cannot be right for that country.
 */
export function composePhone(dial: string, typed: string): { phone: string; problem: boolean } {
	if (typed.trim() === '') return { phone: '', problem: false };
	const check = validatePhone(dial, typed);
	return check.ok ? { phone: `${dial} ${check.e164.slice(dial.length)}`, problem: false } : { phone: '', problem: true };
}

export function buildAppointmentMailto(to: string, request: AppointmentRequest): string {
	const subject = `Appointment request: ${request.service || 'General enquiry'}`;
	const lines = [
		`Name: ${request.name.trim()}`,
		`Email: ${request.email.trim()}`,
		`Phone: ${request.phone.trim() || 'Not given'}`,
		`Preferred date: ${request.date || 'Not specified'}`,
		`Service: ${request.service || 'Not specified'}`,
		'',
		request.message.trim() || '(no message)',
	];
	const params = new URLSearchParams({ subject, body: lines.join('\n') });
	// URLSearchParams encodes spaces as "+", which mail clients would show literally.
	return `mailto:${to}?${params.toString().replace(/\+/g, '%20')}`;
}
