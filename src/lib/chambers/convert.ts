import { CURRENCY_SIGN } from '../finance/charge';
import type { ChamberRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import { SLOT_MINUTES, type Chamber } from './content';

export const CHAMBER_DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'] as const;
export type ChamberDay = (typeof CHAMBER_DAYS)[number];

/** Pure conversions between what the backend keeps for a chamber and what the website works with. */

/** The days as the website counts them: 0 (Sunday) to 6 (Saturday). */
export const dayNumbers = (days: readonly string[]): number[] =>
	days.map((day) => (CHAMBER_DAYS as readonly string[]).indexOf(day)).filter((index) => index >= 0).sort((a, b) => a - b);

export const dayNames = (numbers: readonly number[]): ChamberDay[] => numbers.map((index) => CHAMBER_DAYS[index]).filter((day): day is ChamberDay => day !== undefined);

/** "800" -> "৳800". The backend keeps the number only. */
export const feeText = (text: string): string => {
	const amount = text.replace(/[^\d.,]/g, '').trim();
	return amount ? `${CURRENCY_SIGN}${amount}` : text.trim();
};

/** "৳800" -> "800": what is sent to the backend. */
export const feeNumber = (fee: string): string => fee.replace(/[^\d.,]/g, '').replace(/^[.,]+|[.,]+$/g, '');

/** The backend gives the picture's address only; the card crops it, so a usual photo shape is used for its box. */
const PHOTO_WIDTH = 800;
const PHOTO_HEIGHT = 600;

const pick = (text: { en?: string; bn?: string } | null | undefined, locale: Locale): string => (locale === 'bn' ? text?.bn?.trim() || text?.en || '' : text?.en?.trim() || text?.bn || '');

/** A backend chamber as the pages use it (the language chosen, the fee with the taka sign, the days as numbers). */
export function toChamber(record: ChamberRecord, locale: Locale): Chamber {
	return {
		id: record.id,
		name: pick(record.name, locale),
		nameEn: pick(record.name, 'en'),
		address: pick(record.address, locale),
		offlineFee: feeText(record.offlineFeeText),
		schedule: { days: dayNumbers(record.openDays), from: record.opensAt, to: record.closesAt, slotMinutes: SLOT_MINUTES },
		...(record.imageUrl ? { image: { src: record.imageUrl, alt: pick(record.imageAlt, locale) || pick(record.name, locale), width: PHOTO_WIDTH, height: PHOTO_HEIGHT } } : {}),
	};
}
