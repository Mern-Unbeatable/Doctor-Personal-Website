import type { Bilingual, SettingsChanges, SettingsRecord } from '../api/backend';
import { dayNames, dayNumbers } from '../chambers/convert';
import { SLOT_MINUTES } from '../chambers/content';
import { validateSchedule, WEEKDAY_KEYS } from '../chambers/schedule';

/** The dashboard form for the clinic settings and its checks. The backend keeps every text in English and Bangla. */

export type SettingsSection = 'contact' | 'hours' | 'timing' | 'online';
export const SETTINGS_SECTIONS: readonly SettingsSection[] = ['contact', 'hours', 'timing', 'online'];

export type Weekday = (typeof WEEKDAY_KEYS)[number];

export interface HoursRow {
	daysEn: string;
	daysBn: string;
	hoursEn: string;
	hoursBn: string;
}

export interface TimingRow {
	daysEn: string;
	daysBn: string;
	placeEn: string;
	placeBn: string;
	timingEn: string;
	timingBn: string;
}

export interface SettingsForm {
	email: string;
	phone: string;
	/** One address per line (the Bangla line at the same place translates the English line). */
	addressEn: string;
	addressBn: string;
	hours: HoursRow[];
	timings: TimingRow[];
	online: { days: Record<Weekday, boolean>; from: string; to: string };
}

export type SettingsErrors = Record<string, string>;

export const emptyHoursRow = (): HoursRow => ({ daysEn: '', daysBn: '', hoursEn: '', hoursBn: '' });
export const emptyTimingRow = (): TimingRow => ({ daysEn: '', daysBn: '', placeEn: '', placeBn: '', timingEn: '', timingBn: '' });

const noDays = (): Record<Weekday, boolean> => Object.fromEntries(WEEKDAY_KEYS.map((key) => [key, false])) as Record<Weekday, boolean>;

export const emptySettingsForm = (): SettingsForm => ({ email: '', phone: '', addressEn: '', addressBn: '', hours: [], timings: [], online: { days: noDays(), from: '10:00', to: '17:00' } });

const bySort = <T extends { sortOrder: number }>(items: readonly T[]): T[] => [...items].sort((a, b) => a.sortOrder - b.sortOrder);
const text = (value: string | undefined | null): string => (value ?? '').trim();
const rawLines = (value: string): string[] => value.split(/\r?\n/).map((line) => line.trim());

export function formFromSettings(record: SettingsRecord): SettingsForm {
	const numbers = dayNumbers(record.onlineOpenDays);
	const addresses = bySort(record.addresses);
	return {
		email: record.clinicEmail,
		phone: record.clinicPhone,
		addressEn: addresses.map((address) => text(address.line.en)).join('\n'),
		addressBn: addresses.map((address) => text(address.line.bn)).join('\n'),
		hours: bySort(record.openingHours).map((row) => ({ daysEn: text(row.daysLabel.en), daysBn: text(row.daysLabel.bn), hoursEn: text(row.hoursLabel.en), hoursBn: text(row.hoursLabel.bn) })),
		timings: bySort(record.appointmentTimings).map((row) => ({
			daysEn: text(row.daysLabel.en),
			daysBn: text(row.daysLabel.bn),
			placeEn: text(row.placeLabel.en),
			placeBn: text(row.placeLabel.bn),
			timingEn: text(row.timingLabel.en),
			timingBn: text(row.timingLabel.bn),
		})),
		online: { days: Object.fromEntries(WEEKDAY_KEYS.map((key, index) => [key, numbers.includes(index)])) as Record<Weekday, boolean>, from: clock24(record.onlineOpensAt), to: clock24(record.onlineClosesAt) },
	};
}

/** The addresses as the backend wants them: an English line with the Bangla line at the same place. */
const addressPairs = (form: SettingsForm): { en: string; bn: string }[] => {
	const bangla = rawLines(form.addressBn);
	return rawLines(form.addressEn).map((en, index) => ({ en, bn: bangla[index] ?? '' })).filter((pair) => pair.en !== '');
};

const pair = (en: string, bn: string): Bilingual => ({ en: en.trim(), bn: bn.trim() });

const onlineSchedule = (form: SettingsForm) => ({ days: WEEKDAY_KEYS.flatMap((key, index) => (form.online.days[key] ? [index] : [])), from: form.online.from.trim(), to: form.online.to.trim(), slotMinutes: SLOT_MINUTES });

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What is wrong with one part of the form, by field. Empty when it is fine. */
export function validateSettings(section: SettingsSection, form: SettingsForm): SettingsErrors {
	const errors: SettingsErrors = {};
	if (section === 'contact') {
		if (!EMAIL.test(form.email.trim())) errors.email = 'Enter an email address like name@clinic.com.';
		if (!form.phone.trim()) errors.phone = 'Enter the clinic phone number.';
		const addresses = addressPairs(form);
		if (addresses.length === 0) errors.addressEn = 'Enter at least one address line.';
		else if (rawLines(form.addressBn).filter(Boolean).length > addresses.length) errors.addressBn = 'There are more Bangla lines than English lines. Each Bangla line translates the English line at the same place.';
	}
	if (section === 'hours') {
		form.hours.forEach((row, index) => {
			if (!row.daysEn.trim() || !row.hoursEn.trim()) errors[`hours.${index}`] = 'Fill in the days and the hours (in English).';
		});
	}
	if (section === 'timing') {
		form.timings.forEach((row, index) => {
			if (!row.daysEn.trim() || !row.placeEn.trim() || !row.timingEn.trim()) errors[`timing.${index}`] = 'Fill in the days, the place and the timing (in English).';
		});
	}
	if (section === 'online') {
		for (const [key, message] of Object.entries(validateSchedule(onlineSchedule(form)))) errors[`online.${key}`] = message;
	}
	return errors;
}

/** What is sent for one part of the form. */
export function changesFor(section: SettingsSection, form: SettingsForm): SettingsChanges {
	if (section === 'contact') return { clinicEmail: form.email.trim(), clinicPhone: form.phone.trim(), addresses: addressPairs(form).map((address) => ({ line: pair(address.en, address.bn) })) };
	if (section === 'hours') return { openingHours: form.hours.map((row) => ({ daysLabel: pair(row.daysEn, row.daysBn), hoursLabel: pair(row.hoursEn, row.hoursBn) })) };
	if (section === 'timing') return { appointmentTimings: form.timings.map((row) => ({ daysLabel: pair(row.daysEn, row.daysBn), placeLabel: pair(row.placeEn, row.placeBn), timingLabel: pair(row.timingEn, row.timingBn) })) };
	const schedule = onlineSchedule(form);
	return { onlineOpenDays: dayNames(schedule.days), onlineOpensAt: clock12(schedule.from), onlineClosesAt: clock12(schedule.to) };
}

/** The time box wants 24 hours. The saved value may already be "10:00", or "10:00 AM" from the settings body. */
function clock24(value: string): string {
	const ampm = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(value.trim());
	if (!ampm) return value.trim();
	let hour = Number(ampm[1]) % 12;
	if (ampm[3]!.toUpperCase() === 'PM') hour += 12;
	return `${String(hour).padStart(2, '0')}:${ampm[2]}`;
}

/** What PUT /api/settings asks for: "10:00" -> "10:00 AM", "17:00" -> "05:00 PM". */
function clock12(value: string): string {
	const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
	if (!match) return value.trim();
	const hour = Number(match[1]);
	const suffix = hour >= 12 ? 'PM' : 'AM';
	const h12 = hour % 12 || 12;
	return `${String(h12).padStart(2, '0')}:${match[2]} ${suffix}`;
}

/** Everything at once: the first time the settings are saved. */
export const fullBody = (form: SettingsForm): SettingsChanges => Object.assign({}, ...SETTINGS_SECTIONS.map((section) => changesFor(section, form)));

export function settingsProblemText(status: number, said: string): string {
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change the settings.';
	if (status === 0) return 'The server cannot be reached. Please check your connection and try again.';
	return said || 'Something went wrong. Please try again.';
}
