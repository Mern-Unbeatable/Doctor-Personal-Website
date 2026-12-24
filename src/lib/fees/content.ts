/** Figma “Consultation Fees” pricing cards. */

export const FEES_HEADING = 'Consultation Fees';

export const FEES_SUBTITLE = 'Simple and transparent pricing for quality medical care.';

/** Above the Offline card: the visitor picks the chamber whose fee is shown. */
export const FEES_CHAMBER_LABEL = 'Choose a chamber';

export const FEES_NO_CHAMBERS = 'Chamber visits will be listed here soon.';

/** The pricing section's toggle: online packages first, then the chamber visits. */
export const FEES_TOGGLE_ORDER = ['online', 'offline'] as const;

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
	/** Offline plans only: which chamber the plan is for (see ./chamber-link.ts). */
	chamberId?: string;
	nameEn?: string;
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
