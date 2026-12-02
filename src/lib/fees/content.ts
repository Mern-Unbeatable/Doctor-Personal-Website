/** Figma “Consultation Fees” pricing cards. */

export const FEES_HEADING = 'Consultation Fees';

export const FEES_SUBTITLE = 'Simple and transparent pricing for quality medical care.';

/** Offline packages are for the chamber (in person); online packages are for video consultations. */
export const PACKAGE_CATEGORIES = ['offline', 'online'] as const;
export type PackageCategory = (typeof PACKAGE_CATEGORIES)[number];

export type FeePlan = {
	id: string;
	/** Missing in plans saved before categories existed: those count as offline. */
	category?: PackageCategory;
	name: string;
	/** Optional line under the name. */
	description?: string;
	/** Optional, for example "30 minutes" or "1 month". */
	duration?: string;
	/** A paused package (false) is hidden from the website. Missing means active. */
	active?: boolean;
	price: string;
	period: string;
	featured: boolean;
	includesLabel: string;
	features: readonly string[];
	cta: { label: string; href: string };
};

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

export const categoryOf = (plan: Pick<FeePlan, 'category'>): PackageCategory => plan.category ?? 'offline';

export const isActivePlan = (plan: Pick<FeePlan, 'active'>): boolean => plan.active !== false;

/** The packages shown for one category: active ones only, in their saved order. */
export const plansByCategory = (plans: readonly FeePlan[], category: PackageCategory): FeePlan[] =>
	plans.filter((plan) => isActivePlan(plan) && categoryOf(plan) === category);

export const FEES_LAYOUT = {
	sectionId: 'fees',
	headingId: 'fees-heading',
} as const;

/** Splits "৳70" into the currency symbol and the amount so each can be styled on its own. */
export function splitPrice(price: string): { currency: string; amount: string } {
	const amountStart = price.search(/\d/);
	if (amountStart < 0) return { currency: '', amount: price };
	return { currency: price.slice(0, amountStart), amount: price.slice(amountStart) };
}
