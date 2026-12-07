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
