/** Menu icon names for the patient and compounder dashboards. The pictures themselves are Lucide icons. */
export const ICON_NAMES = [
	'grid',
	'home',
	'tag',
	'help',
	'award',
	'calendar',
	'users',
	'file',
	'star',
	'user',
	'chat',
	'mail',
	'logout',
	'chevrons-left',
	'chevrons-right',
] as const;

export type IconName = (typeof ICON_NAMES)[number];
