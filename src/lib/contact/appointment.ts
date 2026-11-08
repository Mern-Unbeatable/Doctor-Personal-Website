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

export function validateAppointment(request: AppointmentRequest): AppointmentErrors {
	const errors: AppointmentErrors = {};
	if (!request.name.trim()) errors.name = 'Please enter your name.';
	if (!request.email.trim()) errors.email = 'Please enter your email.';
	else if (!EMAIL_PATTERN.test(request.email.trim())) errors.email = 'Please enter a valid email address.';
	if (!request.service) errors.service = 'Please choose a service.';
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
