import type { IconName } from './icons';

/** One item of the menu of a dashboard. */
export interface NavItem {
	id: string;
	label: string;
	icon: IconName;
	/** A small number shown on the item, for example unread messages. */
	badge?: number;
	/** A heading shown above the first item of each group, like Clinic and Website in the doctor dashboard. */
	group?: string;
}

/** The picture of each area a compounder can open. */
export const MODULE_ICONS: Record<string, IconName> = {
	appointments: 'calendar',
	patients: 'users',
	blog: 'file',
	about: 'award',
	faq: 'help',
	website: 'home',
	packages: 'tag',
	fees: 'tag',
	documents: 'file',
	chambers: 'home',
	reviews: 'star',
	finance: 'tag',
	messages: 'chat',
	settings: 'home',
};
