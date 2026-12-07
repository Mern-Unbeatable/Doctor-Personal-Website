import type { SettingsRecord } from '../api/backend';
import { dayNumbers } from '../chambers/convert';
import { SLOT_MINUTES, type WeeklySchedule } from '../chambers/content';
import type { FeePlan } from '../fees/content';
import type { Locale } from '../i18n/locale';
import { pick } from '../fees/convert';

/** Pure conversions between what the backend keeps for the clinic settings and what the pages show. */

/** The contact details, opening hours and appointment table, in the visitor's language. */
export interface ClinicView {
	email: string;
	phone: string;
	/** One line per row. */
	location: string[];
	hours: { days: string; hours: string }[];
	schedule: { week: string; place: string; timing: string }[];
}

const bySort = <T extends { sortOrder: number }>(items: readonly T[] | undefined): T[] => [...(items ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);

/** The settings for a page. Without saved settings every part is empty. */
export function toClinicView(record: SettingsRecord | null, locale: Locale): ClinicView {
	return {
		email: record?.clinicEmail ?? '',
		phone: record?.clinicPhone ?? '',
		location: bySort(record?.addresses).map((address) => pick(address.line, locale)).filter(Boolean),
		hours: bySort(record?.openingHours).map((row) => ({ days: pick(row.daysLabel, locale), hours: pick(row.hoursLabel, locale) })),
		schedule: bySort(record?.appointmentTimings).map((row) => ({ week: pick(row.daysLabel, locale), place: pick(row.placeLabel, locale), timing: pick(row.timingLabel, locale) })),
	};
}

/** When the online video consultation can be booked. No days without saved settings (nothing can be booked). */
export function toOnlineSchedule(record: SettingsRecord | null): WeeklySchedule {
	return { days: dayNumbers(record?.onlineOpenDays ?? []), from: record?.onlineOpensAt ?? '10:00', to: record?.onlineClosesAt ?? '17:00', slotMinutes: SLOT_MINUTES };
}

/** The fee shown for the online video consultation: the price of every online plan the website shows ("৳600 / ৳800 / ৳1000"). */
export function onlineFeeText(plans: readonly FeePlan[]): string {
	const prices = plans.filter((plan) => plan.category === 'online' && plan.active !== false).map((plan) => plan.price);
	return [...new Set(prices)].join(' / ');
}
