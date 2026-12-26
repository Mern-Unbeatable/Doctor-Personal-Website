/**
 * Dashboard content. The figures below are SAMPLE data until the appointments backend exists;
 * every export is shaped so a database query can replace it without touching the components.
 */

/** Clinic dates and greetings follow Bangladesh Standard Time, not the server's zone. */
export const CLINIC_TIME_ZONE = 'Asia/Dhaka';

/** Today's date in the clinic's time zone, as YYYY-MM-DD. */
export function clinicToday(now = new Date()): string {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone: CLINIC_TIME_ZONE,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	}).format(now);
}

export const DASHBOARD_DOCTOR = {
	name: 'Dr. Alif',
	role: 'Medicine Specialist',
	avatar: '/assets/footerImage.webp',
	heroImage: {
		src: '/assets/dr-dashboard.webp',
		alt: 'Dr. Alif smiling in a white coat with arms crossed',
		width: 896,
		height: 1200,
	},
	/** Portrait on the login page: the same photo as the dashboard card. */
	loginImage: {
		src: '/assets/dr-dashboard.webp',
		alt: 'Dr. Alif smiling in a white coat with arms crossed',
		width: 896,
		height: 1200,
	},
} as const;

export type NavIcon =
	| 'download'
	| 'upload'
	| 'chat'
	| 'grid'
	| 'calendar'
	| 'users'
	| 'stethoscope'
	| 'file'
	| 'star'
	| 'mail'
	| 'settings'
	| 'home'
	| 'tag'
	| 'help'
	| 'award'
	| 'video'
	| 'logout'
	| 'plus'
	| 'external'
	| 'chevrons-left'
	| 'chevrons-right'
	| 'edit'
	| 'menu'
	| 'trash'
	| 'chart';

export interface DashboardNavItem {
	label: string;
	icon: NavIcon;
	href: string;
	group: 'Clinic' | 'Website' | 'Account';
}

export const DASHBOARD_NAV: readonly DashboardNavItem[] = [
	{ label: 'Dashboard', icon: 'grid', href: '/dashboard', group: 'Clinic' },
	{ label: 'Appointments', icon: 'calendar', href: '/dashboard/appointments', group: 'Clinic' },
	{ label: 'Patients', icon: 'users', href: '/dashboard/patients', group: 'Clinic' },
	{ label: 'Patient Care', icon: 'file', href: '/dashboard/patient-care', group: 'Clinic' },
	{ label: 'Collections', icon: 'tag', href: '/dashboard/payments', group: 'Clinic' },
	{ label: 'Messages', icon: 'chat', href: '/dashboard/messages', group: 'Clinic' },
	{ label: 'Notifications', icon: 'mail', href: '/dashboard/notifications', group: 'Clinic' },
	{ label: 'Finance', icon: 'chart', href: '/dashboard/finance', group: 'Clinic' },
	{ label: 'Compounders', icon: 'users', href: '/dashboard/compounders', group: 'Clinic' },
	{ label: 'About Page', icon: 'users', href: '/dashboard/about', group: 'Website' },
	{ label: 'Blog', icon: 'file', href: '/dashboard/blog', group: 'Website' },
	{ label: 'Health Videos', icon: 'video', href: '/dashboard/videos', group: 'Website' },
	{ label: 'Case Studies', icon: 'file', href: '/dashboard/case-studies', group: 'Website' },
	{ label: 'Services', icon: 'stethoscope', href: '/dashboard/services', group: 'Website' },
	{ label: 'Expertise', icon: 'award', href: '/dashboard/expertise', group: 'Website' },
	{ label: 'Fees', icon: 'tag', href: '/dashboard/fees', group: 'Website' },
	{ label: 'Chambers', icon: 'home', href: '/dashboard/chambers', group: 'Website' },
	{ label: 'Reviews', icon: 'star', href: '/dashboard/reviews', group: 'Website' },
	{ label: 'FAQ', icon: 'help', href: '/dashboard/faq', group: 'Website' },
	{ label: 'Settings', icon: 'settings', href: '/dashboard/settings', group: 'Account' },
];

export const NAV_GROUPS = ['Clinic', 'Website', 'Account'] as const;

export function getGreeting(hour: number): string {
	if (hour >= 5 && hour < 12) return 'Good Morning';
	if (hour >= 12 && hour < 17) return 'Good Afternoon';
	return 'Good Evening';
}

export type DayFilter = 'today' | 'tomorrow' | 'week';

export const DASHBOARD_DAY_FILTERS: readonly { value: DayFilter; label: string }[] = [
	{ value: 'today', label: 'Today' },
	{ value: 'tomorrow', label: 'Tomorrow' },
	{ value: 'week', label: 'This week' },
];

export const WEEKDAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

export interface MonthGrid {
	label: string;
	weeks: (number | null)[][];
	today: number | null;
}

/** Sunday-first month grid; `month` is 0-based. `todayDate` marks today inside that month. */
export function buildMonth(year: number, month: number, todayDate?: number): MonthGrid {
	const first = new Date(Date.UTC(year, month, 1));
	const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
	const cells: (number | null)[] = Array.from({ length: first.getUTCDay() }, () => null);
	for (let day = 1; day <= daysInMonth; day++) cells.push(day);
	while (cells.length % 7 !== 0) cells.push(null);
	const weeks: (number | null)[][] = [];
	for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
	const label = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first);
	return { label, weeks, today: todayDate ?? null };
}
