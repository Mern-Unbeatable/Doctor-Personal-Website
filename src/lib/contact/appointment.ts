/** Appointment-request validation and mailto delivery (no backend required). */

export type AppointmentRequest = {
	name: string;
	email: string;
	date: string;
	service: string;
	message: string;
};

export type AppointmentField = keyof AppointmentRequest;
export type AppointmentErrors = Partial<Record<AppointmentField, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ValidationMessages = { name: string; email: string; emailInvalid: string; service: string };

const ENGLISH_MESSAGES: ValidationMessages = {
	name: 'Please enter your name.',
	email: 'Please enter your email.',
	emailInvalid: 'Please enter a valid email address.',
	service: 'Please choose a service.',
};

/** `messages` lets the form show the errors in the visitor's language. */
export function validateAppointment(request: AppointmentRequest, messages: ValidationMessages = ENGLISH_MESSAGES): AppointmentErrors {
	const errors: AppointmentErrors = {};
	if (!request.name.trim()) errors.name = messages.name;
	if (!request.email.trim()) errors.email = messages.email;
	else if (!EMAIL_PATTERN.test(request.email.trim())) errors.email = messages.emailInvalid;
	if (!request.service) errors.service = messages.service;
	return errors;
}

export function buildAppointmentMailto(to: string, request: AppointmentRequest): string {
	const subject = `Appointment request: ${request.service || 'General enquiry'}`;
	const lines = [
		`Name: ${request.name.trim()}`,
		`Email: ${request.email.trim()}`,
		`Preferred date: ${request.date || 'Not specified'}`,
		`Service: ${request.service || 'Not specified'}`,
		'',
		request.message.trim() || '(no message)',
	];
	const params = new URLSearchParams({ subject, body: lines.join('\n') });
	// URLSearchParams encodes spaces as "+", which mail clients would show literally.
	return `mailto:${to}?${params.toString().replace(/\+/g, '%20')}`;
}
