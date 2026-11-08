export const HERO_TITLE = 'Meet Dr. Thomas';

export const HERO_CREDENTIALS = 'MBBS, FCPS (Medicine)';

export const HERO_IMAGE = {
	src: '/assets/doctor.webp',
	alt: 'Dr. Thomas smiling in a white coat and glasses, holding a clipboard and pen',
	width: 1344,
	height: 1800,
} as const;

export const HERO_PRIMARY_CTA = {
	label: 'Book Appointment',
	href: '/book-appointment',
} as const;

export const HERO_STATS = [
	{ value: '10k+', label: 'Satisfied Patients' },
	{ value: '10+', label: 'Years of Experience' },
] as const;

export const HERO_LAYOUT = {
	imageMaxWidth: 'min(52vw, 34rem)',
	imageMaxWidthMobile: 'min(88vw, 22rem)',
} as const;
