/** Testing switch: true shows a long doctor name in the hero to check how it fits. Set false to show the real title again. */
export const HERO_TEST_LONG_NAME = false;
export const HERO_TITLE = HERO_TEST_LONG_NAME ? 'Meet Dr. Md. Ridoy Hasan Kamrul' : 'Meet Dr. Alif';

export const HERO_CREDENTIALS = 'MBBS, FCPS (Medicine)';

export const HERO_IMAGE = {
	src: '/assets/doctor.webp',
	alt: 'Dr. Alif smiling in a white coat and glasses, holding a clipboard and pen',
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
