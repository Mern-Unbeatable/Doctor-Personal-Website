import type { SettingsChanges, SettingsRecord } from '../api/backend';
import { dayNumbers } from '../chambers/convert';
import { SLOT_MINUTES, type WeeklySchedule } from '../chambers/content';
import type { FeePlan } from '../fees/content';
import type { Locale } from '../i18n/locale';
import { pick } from '../fees/convert';
import type { Social, SocialLinks } from '../store/collections';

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

const NETWORK_TO_ID: Record<string, string> = { X: 'x', TWITTER: 'x', FACEBOOK: 'facebook', INSTAGRAM: 'instagram', YOUTUBE: 'youtube', LINKEDIN: 'linkedin' };
const ID_TO_NETWORK: Record<string, string> = { x: 'X', facebook: 'FACEBOOK', instagram: 'INSTAGRAM', youtube: 'YOUTUBE', linkedin: 'LINKEDIN' };

/** Contact page and footer icons from `socialLinks`. `CONTACT` is the contact page, `FOOTER` is the footer. */
export function socialsFromApi(links: SettingsRecord['socialLinks'] | undefined, locale: Locale): SocialLinks {
	const contactSocials: Social[] = [];
	const footerSocials: Social[] = [];
	for (const link of [...(links ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)) {
		const placement = link.placement.trim().toUpperCase();
		const item: Social = {
			id: NETWORK_TO_ID[link.network.trim().toUpperCase()] ?? link.network.trim().toLowerCase(),
			label: pick(link.label, locale) || link.network,
			href: link.url.trim(),
		};
		if (!item.href) continue;
		if (placement === 'FOOTER') footerSocials.push(item);
		else if (placement === 'CONTACT') contactSocials.push(item);
	}
	return { contactSocials, footerSocials };
}

/** The form's two lists as the settings body. A save replaces the whole `socialLinks` list. */
export function socialsToApi(links: SocialLinks): NonNullable<SettingsChanges['socialLinks']> {
	const row = (item: Social, placement: 'CONTACT' | 'FOOTER') => ({
		placement,
		network: ID_TO_NETWORK[item.id] ?? item.id.trim().toUpperCase(),
		label: { en: item.label.trim(), bn: '' },
		url: item.href.trim(),
	});
	return [...links.contactSocials.map((item) => row(item, 'CONTACT')), ...links.footerSocials.map((item) => row(item, 'FOOTER'))];
}

/** The doctor's public profile fields from GET /api/settings, in the visitor's language. */
export interface DoctorProfile {
	name: string;
	degrees: string;
	specialty: string;
	bmdcRegNo: string;
}

export function toDoctorProfile(record: SettingsRecord | null, locale: Locale): DoctorProfile {
	return {
		name: record?.doctorName ? pick(record.doctorName, locale) : '',
		degrees: record?.degrees ? pick(record.degrees, locale) : '',
		specialty: record?.specialty ? pick(record.specialty, locale) : '',
		bmdcRegNo: record?.bmdcRegNo?.trim() ?? '',
	};
}

/** The fee shown for the online video consultation: the price of every online plan the website shows ("৳600 / ৳800 / ৳1000"). */
export function onlineFeeText(plans: readonly FeePlan[]): string {
	const prices = plans.filter((plan) => plan.category === 'online' && plan.active !== false).map((plan) => plan.price);
	return [...new Set(prices)].join(' / ');
}
