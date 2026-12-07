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
