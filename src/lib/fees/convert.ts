import type { Bilingual, FeeRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import type { FeePlan } from './content';

/** What a plan says when the backend has no list heading, button text or "per" label. */
export const DEFAULTS = {
	heading: { en: "What's included:", bn: 'যা যা থাকছে:' },
	button: { en: 'Book Appointment', bn: 'অ্যাপয়েন্টমেন্ট বুক করুন' },
	perVisit: { en: 'per visit', bn: 'প্রতি ভিজিট' },
	perSession: { en: 'per session', bn: 'প্রতি সেশন' },
} as const;

/** The text in the chosen language; the English when the Bangla is empty. */
export const pick = (text: Partial<Bilingual> | null | undefined, locale: Locale): string =>
	locale === 'bn' ? text?.bn?.trim() || text?.en?.trim() || '' : text?.en?.trim() || text?.bn?.trim() || '';

/** "80" -> "৳80" (the amount is kept as the doctor wrote it). */
export const priceLabel = (priceText: string): string => {
	const text = priceText.trim().replace(/^[$৳]\s*/, '');
	return /^\d/.test(text) ? `৳${text}` : text;
};

/** A backend fee as the pricing cards and the booking page use it (the language chosen). */
export function toFeePlan(record: FeeRecord, locale: Locale): FeePlan {
	const description = pick(record.shortDescription, locale);
	const duration = pick(record.duration, locale);
	return {
		id: record.id,
		category: record.type === 'ONLINE' ? 'online' : 'offline',
		name: pick(record.name, locale),
		...(description ? { description } : {}),
		...(duration ? { duration } : {}),
		...(record.showOnWebsite ? {} : { active: false }),
		price: priceLabel(record.priceText),
		period: pick(record.perLabel, locale),
		featured: record.highlighted,
		includesLabel: DEFAULTS.heading[locale],
		features: record.includedItems.map((item) => pick(item, locale)).filter(Boolean),
		cta: { label: pick(record.buttonText, locale) || DEFAULTS.button[locale], href: locale === 'bn' ? '/bn/book-appointment' : '/book-appointment' },
		...(record.type === 'OFFLINE' ? { nameEn: record.name.en ?? '', ...(record.chamberId ? { chamberId: record.chamberId } : {}) } : {}),
	};
}
