import type { Chamber } from '../chambers/content';
import type { FeePlan } from './content';

/** Sample plans for the tests only: the real ones are kept by the backend (see ./backend.ts). */

export const FEE_PLANS: readonly FeePlan[] = [
	{
		id: 'basic',
		category: 'offline',
		name: 'Basic Consultation',
		price: '৳800',
		period: '/visit',
		featured: false,
		includesLabel: "What's included:",
		features: [
			'General medical consultation',
			'Basic health assessment',
			'Diagnosis & medical advice',
			'Prescription (if required)',
		],
		cta: { label: 'Get Started', href: '/book-appointment' },
	},
	{
		id: 'standard',
		category: 'offline',
		name: 'Standard Care Plan',
		price: '৳1000',
		period: '/visit',
		featured: true,
		includesLabel: "What's included:",
		features: [
			'Detailed medical consultation',
			'Chronic condition evaluation',
			'Personalized treatment plan',
			'Lifestyle & preventive guidance',
		],
		cta: { label: 'Get Started', href: '/book-appointment' },
	},
	{
		id: 'comprehensive',
		category: 'offline',
		name: 'Comprehensive Care',
		price: '৳1200',
		period: '/visit',
		featured: false,
		includesLabel: "What's included:",
		features: [
			'In-depth health evaluation',
			'Chronic disease management',
			'Preventive screening guidance',
			'Follow-up consultation support',
		],
		cta: { label: 'Get Started', href: '/book-appointment' },
	},
] as const;

/** The online (video) packages. */
export const ONLINE_FEE_PLANS: readonly FeePlan[] = [
	{
		id: 'online-basic',
		category: 'online',
		name: 'Online Basic Consultation',
		price: '৳600',
		period: '/session',
		featured: false,
		includesLabel: "What's included:",
		features: [
			'Video consultation with the doctor',
			'Review of your symptoms and reports',
			'Diagnosis & medical advice',
			'e-Prescription (if required)',
		],
		cta: { label: 'Get Started', href: '/book-appointment' },
	},
	{
		id: 'online-care',
		category: 'online',
		name: 'Online Care Plan',
		price: '৳800',
		period: '/session',
		featured: true,
		includesLabel: "What's included:",
		features: [
			'Extended video consultation',
			'Chronic condition review',
			'Personalized treatment plan',
			'Lifestyle & preventive guidance',
		],
		cta: { label: 'Get Started', href: '/book-appointment' },
	},
	{
		id: 'online-comprehensive',
		category: 'online',
		name: 'Online Comprehensive Care',
		price: '৳1000',
		period: '/session',
		featured: false,
		includesLabel: "What's included:",
		features: [
			'In-depth video health evaluation',
			'Chronic disease management',
			'Follow-up consultation support',
			'Message support between visits',
		],
		cta: { label: 'Get Started', href: '/book-appointment' },
	},
] as const;

/** Every built-in package: offline first, then online. */
export const ALL_FEE_PLANS: readonly FeePlan[] = [...FEE_PLANS, ...ONLINE_FEE_PLANS];

const SAMPLE_SCHEDULE = { days: [0, 1, 2, 3], from: '17:00', to: '21:00', slotMinutes: 10 };

/** The Offline plan of the first sample chamber: the dashboard gives it the chamber's English name. */
export const SQUARE_PLAN: FeePlan = { ...FEE_PLANS[0]!, id: 'square-plan', name: 'Square Hospital', nameEn: 'Square Hospital' };

/** Chambers for the Offline side of the pricing section: each has its own fee. */
export const SAMPLE_CHAMBERS: readonly Chamber[] = [
	{ id: 'square', name: 'Square Hospital', address: 'Panthapath, Dhaka', offlineFee: '৳2000', schedule: SAMPLE_SCHEDULE },
	{ id: 'united', name: 'United Hospital', address: 'Gulshan, Dhaka', offlineFee: '৳2500', schedule: { ...SAMPLE_SCHEDULE, days: [5, 6] } },
];
