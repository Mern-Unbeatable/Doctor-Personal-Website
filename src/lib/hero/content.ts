export const HERO_TITLE = 'Meet Dr. Thomas';

export const HERO_CREDENTIALS = 'MBBS, FCPS (Medicine)';

export const HERO_IMAGE = {
	src: '/assets/dr.png',
	alt: 'Dr. Thomas in a white coat holding a clipboard and pen',
	width: 720,
	height: 900,
} as const;

export const HERO_PRIMARY_CTA = {
	label: 'Book Appointment',
	href: '#contact',
} as const;

export const HERO_STATS = [
	{ value: '10k+', label: 'Satisfied Patients' },
	{ value: '10+', label: 'Years of Experience' },
] as const;

export const HERO_LAYOUT = {
	titleSize: 'clamp(3rem, 13.5vw, 9rem)',
	imageMaxWidth: 'min(52vw, 34rem)',
	imageMaxWidthMobile: 'min(88vw, 22rem)',
	credentialsTop: '48%',
	credentialsRight: 'clamp(1.25rem, 9vw, 7rem)',
	titleTop: '36%',
} as const;
