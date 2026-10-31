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
	frameRadius: '1.75rem',
	titleSize: 'clamp(2.85rem, 12.5vw, 8.35rem)',
	imageMaxWidth: 'min(46vw, 31rem)',
	imageMaxWidthMobile: 'min(82vw, 21rem)',
} as const;
