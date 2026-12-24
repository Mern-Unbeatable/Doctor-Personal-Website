import type { Chamber } from '../chambers/content';
import { describeDays, describeOpening } from '../chambers/format';
import { localePath, type Locale } from '../i18n/locale';
import { planOfChamber } from './chamber-link';
import { plansByCategory, type FeePlan } from './content';
import { DEFAULTS } from './convert';

/**
 * The Offline side of the pricing section: one card per chamber. The price, place and hours are the chamber's own (set on
 * the Chambers page), so a chamber's fee is written in one place only. The words on the card (description, duration,
 * "What's included", button) come from that chamber's Offline fee plan; a chamber without one shows its place and fee only.
 */
export interface OfflineCard {
	chamberId: string;
	name: string;
	address: string;
	days: string;
	hours: string;
	price: string;
	period: string;
	description?: string;
	duration?: string;
	featured: boolean;
	includesLabel: string;
	features: readonly string[];
	cta: { label: string; href: string };
}

/** Where a chamber's button lands: the booking form, with that chamber already chosen. */
export const chamberBookingHref = (chamberId: string, locale: Locale): string =>
	`${localePath(`/book-appointment?chamber=${encodeURIComponent(chamberId)}`, locale)}#contact-info`;

export function offlineCards(chambers: readonly Chamber[], plans: readonly FeePlan[], locale: Locale): OfflineCard[] {
	const offlinePlans = plansByCategory(plans, 'offline').map((plan) => ({ ...plan, nameEn: plan.nameEn ?? plan.name }));
	return chambers
		.filter((chamber) => chamber.name && chamber.offlineFee)
		.map((chamber) => {
			const plan = planOfChamber({ id: chamber.id, nameEn: chamber.nameEn ?? chamber.name }, offlinePlans);
			return {
				chamberId: chamber.id,
				name: chamber.name,
				address: chamber.address,
				days: describeDays(chamber.schedule.days, locale),
				hours: describeOpening(chamber.schedule, locale),
				price: chamber.offlineFee,
				period: plan?.period || DEFAULTS.perVisit[locale],
				...(plan?.description ? { description: plan.description } : {}),
				...(plan?.duration ? { duration: plan.duration } : {}),
				featured: plan?.featured ?? false,
				includesLabel: plan?.includesLabel ?? DEFAULTS.heading[locale],
				features: plan?.features ?? [],
				cta: { label: plan?.cta.label || DEFAULTS.button[locale], href: chamberBookingHref(chamber.id, locale) },
			};
		});
}
