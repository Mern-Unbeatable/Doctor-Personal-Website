export const SITE_BRAND = 'Dr. Thomas';

export const SITE_NAV_LINKS = [
	{ href: '/', label: 'Home' },
	{ href: '/#about', label: 'About' },
	{ href: '/#blog', label: 'Blog' },
	{ href: '/#services', label: 'Services' },
] as const;

export const SITE_CONTACT_CTA = {
	label: 'Contact Me',
	href: '#contact',
	shortLabel: 'Contact',
} as const;
