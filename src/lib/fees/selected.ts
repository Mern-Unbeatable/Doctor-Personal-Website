import type { FeePlan, PackageCategory } from './content';

/** The package a visitor chose on the pricing section: its kind (Offline or Online) and its price. */
export interface ChosenPlan {
	type: PackageCategory;
	fee: string;
}

/**
 * The package named in the booking page's address (?type=offline&plan=<id>), or null when none is named or the name is not
 * one of the shown packages of that kind. The price is read from the saved package, never from the address, so a
 * changed link cannot show a made-up price.
 */
export function chosenPlan(params: URLSearchParams, plans: readonly FeePlan[]): ChosenPlan | null {
	const id = params.get('plan');
	const type: PackageCategory = params.get('type') === 'online' ? 'online' : 'offline';
	if (!id) return null;
	const plan = plans.find((item) => item.id === id && (item.category ?? 'offline') === type && item.active !== false);
	return plan ? { type, fee: plan.price } : null;
}
