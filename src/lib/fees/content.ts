/** Figma “Consultation Fees” pricing cards. */

export const FEES_HEADING = 'Consultation Fees';

export const FEES_SUBTITLE = 'Simple and transparent pricing for quality medical care.';

export type FeePlan = {
	id: string;
	name: string;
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
		name: 'Basic Consultation',
		price: '$70',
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
		name: 'Standard Care Plan',
		price: '$100',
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
		name: 'Comprehensive Care',
		price: '$120',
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

export const FEES_LAYOUT = {
	sectionId: 'fees',
	headingId: 'fees-heading',
} as const;

/** Splits "$70" into the currency symbol and the amount so each can be styled on its own. */
export function splitPrice(price: string): { currency: string; amount: string } {
	const amountStart = price.search(/\d/);
	if (amountStart < 0) return { currency: '', amount: price };
	return { currency: price.slice(0, amountStart), amount: price.slice(amountStart) };
}
