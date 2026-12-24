/**
 * Which chamber an Offline fee plan belongs to. The plan's own chamberId wins when the backend sends one; until then the
 * plan carries the chamber's English name (the dashboard fills it in from the chosen chamber and does not let it be typed).
 */

const key = (name: string | null | undefined): string => (name ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

export interface LinkedPlan {
	chamberId?: string | null | undefined;
	nameEn: string;
}

export interface LinkedChamber {
	id: string;
	nameEn: string;
}

export function chamberOfPlan<C extends LinkedChamber>(plan: LinkedPlan, chambers: readonly C[]): C | undefined {
	if (plan.chamberId) return chambers.find((chamber) => chamber.id === plan.chamberId);
	const name = key(plan.nameEn);
	return name ? chambers.find((chamber) => key(chamber.nameEn) === name) : undefined;
}

/** The plan kept for a chamber, or undefined when it has none yet. */
export function planOfChamber<P extends LinkedPlan>(chamber: LinkedChamber, plans: readonly P[]): P | undefined {
	return plans.find((plan) => chamberOfPlan(plan, [chamber]) !== undefined);
}
