/** Contact page - Figma “Contact Me” hero + info cards. */

export const CONTACT_PAGE_TITLE = 'Contact Me';

export type ContactPageCard = {
	id: 'phone' | 'email' | 'location';
	label: string;
	value: string;
	href?: string;
	icon: 'phone' | 'email' | 'location';
};

export const CONTACT_PAGE_CARDS: readonly ContactPageCard[] = [
	{
		id: 'phone',
		label: "Reach out - I'm here to help",
		value: '+6232 1151 2211',
		href: 'tel:+623211512211',
		icon: 'phone',
	},
	{
		id: 'email',
		label: 'Feel free to reach out by email',
		value: 'hello@drkamrul.com',
		href: 'mailto:hello@drkamrul.com',
		icon: 'email',
	},
	{
		id: 'location',
		label: 'Where did you find me?',
		value: 'California, US',
		icon: 'location',
	},
] as const;

export const CONTACT_PAGE_LAYOUT = {
	heroSectionId: 'contact-hero',
	heroHeadingId: 'contact-page-heading',
	cardsSectionId: 'contact-cards',
} as const;
