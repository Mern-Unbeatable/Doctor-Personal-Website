/**
 * Dashboard content. The figures below are SAMPLE data until the appointments backend exists;
 * every export is shaped so a database query can replace it without touching the components.
 */

/** The clinic is California-based; dates and greetings follow this zone, not the server's. */
export const CLINIC_TIME_ZONE = 'America/Los_Angeles';

export const DASHBOARD_DOCTOR = {
	name: 'Dr. Thomas',
	role: 'Medicine Specialist',
	avatar: '/assets/footerImage.webp',
	heroImage: {
		src: '/assets/dr-dashboard.webp',
		alt: 'Dr. Thomas smiling in a white coat with arms crossed',
		width: 896,
		height: 1200,
	},
	/** Portrait on the login page: the same photo as the dashboard card. */
	loginImage: {
		src: '/assets/dr-dashboard.webp',
		alt: 'Dr. Thomas smiling in a white coat with arms crossed',
		width: 896,
		height: 1200,
	},
} as const;

export interface DashboardNavItem {
	label: string;
	icon: 'grid' | 'calendar' | 'users' | 'stethoscope' | 'file' | 'star' | 'mail' | 'settings';
	/** Pages without an href render as a disabled "Soon" item. */
	href?: string;
}

export const DASHBOARD_NAV: readonly DashboardNavItem[] = [
	{ label: 'Dashboard', icon: 'grid', href: '/dashboard' },
	{ label: 'Appointments', icon: 'calendar', href: '/dashboard/appointments' },
	{ label: 'Patients', icon: 'users', href: '/dashboard/patients' },
	{ label: 'Services & Fees', icon: 'stethoscope', href: '/dashboard/services' },
	{ label: 'Website Content', icon: 'file', href: '/dashboard/content' },
	{ label: 'Patient Reviews', icon: 'star', href: '/dashboard/reviews' },
	{ label: 'Messages', icon: 'mail', href: '/dashboard/messages' },
	{ label: 'Settings', icon: 'settings', href: '/dashboard/settings' },
];

export function getGreeting(hour: number): string {
	if (hour >= 5 && hour < 12) return 'Good Morning';
	if (hour >= 12 && hour < 17) return 'Good Afternoon';
	return 'Good Evening';
}

export function percentChange(current: number, previous: number): { value: number; direction: 'up' | 'down' } {
	if (previous === 0) return { value: 0, direction: 'up' };
	const delta = ((current - previous) / previous) * 100;
	return { value: Math.round(Math.abs(delta)), direction: delta >= 0 ? 'up' : 'down' };
}

export const DASHBOARD_STATS = {
	visitsToday: 104,
	newPatients: { count: 40, previous: 36 },
	oldPatients: { count: 64, previous: 80 },
} as const;

export type DayFilter = 'today' | 'tomorrow' | 'week';

export const DASHBOARD_DAY_FILTERS: readonly { value: DayFilter; label: string }[] = [
	{ value: 'today', label: 'Today' },
	{ value: 'tomorrow', label: 'Tomorrow' },
	{ value: 'week', label: 'This week' },
];

export interface DashboardPatient {
	name: string;
	initials: string;
	visit: string;
	time: string;
	tone: 'mint' | 'steel' | 'sand';
	/** Which day the visit is on; "This week" shows every day. */
	day: Exclude<DayFilter, 'week'>;
}

export const DASHBOARD_PATIENTS: readonly DashboardPatient[] = [
	{ name: 'Stacy Mitchell', initials: 'SM', visit: 'Weekly Visit', time: '9:15 AM', tone: 'mint', day: 'today' },
	{ name: 'Amy Dunham', initials: 'AD', visit: 'Routine Checkup', time: '9:30 AM', tone: 'steel', day: 'today' },
	{ name: 'Demi Joan', initials: 'DJ', visit: 'Report', time: '9:50 AM', tone: 'sand', day: 'today' },
	{ name: 'Susan Myers', initials: 'SM', visit: 'Weekly Visit', time: '10:15 AM', tone: 'mint', day: 'today' },
	{ name: 'Robert Hayes', initials: 'RH', visit: 'Follow-up', time: '10:45 AM', tone: 'steel', day: 'today' },
	{ name: 'Laura Bennett', initials: 'LB', visit: 'New Consultation', time: '9:00 AM', tone: 'mint', day: 'tomorrow' },
	{ name: 'Daniel Ortiz', initials: 'DO', visit: 'Routine Checkup', time: '11:30 AM', tone: 'sand', day: 'tomorrow' },
];

export function patientsForFilter(filter: DayFilter): readonly DashboardPatient[] {
	return filter === 'week' ? DASHBOARD_PATIENTS : DASHBOARD_PATIENTS.filter((patient) => patient.day === filter);
}

export const DASHBOARD_CONSULTATION = {
	patient: 'Denzel White',
	initials: 'DW',
	detail: 'Male - 26 Years 3 Months',
	symptoms: ['Fever', 'Cough', 'Heart Burn'],
	lastChecked: 'Dr Everly on 21 April 2023',
	observation: 'High fever and cough at normal hemoglobin levels.',
	prescription: 'Paracetamol - 2 times a day. Diazepam - Day and Night before meal.',
} as const;

export const DASHBOARD_UPCOMING = {
	title: 'Monthly doctor’s meet',
	when: '8 April, 2023 | 04:00 PM',
} as const;

export const DASHBOARD_DAILY_READ = {
	kicker: 'Daily read',
	title: 'Equitable medical education with efforts toward real change',
	image: {
		src: '/assets/article-care-plan.webp',
		alt: 'Clinician reviewing a care plan',
		width: 3543,
		height: 2362,
	},
} as const;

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
