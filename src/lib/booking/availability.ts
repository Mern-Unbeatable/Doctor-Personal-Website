import { SLOT_MINUTES, type WeeklySchedule } from '../chambers/content';
import type { Locale } from '../i18n/locale';

/** How many days ahead a visitor can book, counting from tomorrow. */
export const BOOKING_WINDOW_DAYS = 21;

const MINUTES_PER_HOUR = 60;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DATE_LOCALE: Record<Locale, string> = { en: 'en-US', bn: 'bn-BD' };

const toMinutes = (time: string): number => {
	const [hours = 0, minutes = 0] = time.split(':').map(Number);
	return hours * MINUTES_PER_HOUR + minutes;
};

const toTime = (minutes: number): string =>
	`${String(Math.floor(minutes / MINUTES_PER_HOUR)).padStart(2, '0')}:${String(minutes % MINUTES_PER_HOUR).padStart(2, '0')}`;

/**
 * The start times of the appointments in one day: every 10 minutes (SLOT_MINUTES) from opening, as long as the
 * appointment ends before closing. A schedule saved earlier with another length is read with the same 10 minutes.
 */
export function slotsFor(schedule: WeeklySchedule): string[] {
	const end = toMinutes(schedule.to);
	const slots: string[] = [];
	for (let start = toMinutes(schedule.from); start + SLOT_MINUTES <= end; start += SLOT_MINUTES) {
		slots.push(toTime(start));
	}
	return slots;
}

/** Day of the week of a "YYYY-MM-DD" date: 0 is Sunday. */
export const weekdayOf = (iso: string): number => new Date(`${iso}T00:00:00Z`).getUTCDay();

const isoDate = (utcMs: number): string => new Date(utcMs).toISOString().slice(0, 10);

/** The dates a visitor can pick, from tomorrow on, on the days the schedule is open. `today` is the local date of the visitor. */
export function datesFor(schedule: WeeklySchedule, today: Date, windowDays = BOOKING_WINDOW_DAYS): string[] {
	const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
	const dates: string[] = [];
	for (let offset = 1; offset <= windowDays; offset += 1) {
		const date = isoDate(todayUtc + offset * MS_PER_DAY);
		if (schedule.days.includes(weekdayOf(date))) dates.push(date);
	}
	return dates;
}

export const formatDateLabel = (iso: string, locale: Locale): string =>
	new Intl.DateTimeFormat(DATE_LOCALE[locale], { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));

const NOON_HOUR = 12;
const BANGLA_PERIOD = { morning: 'পূর্বাহ্ণ', afternoon: 'অপরাহ্ণ' } as const;

/** "1:30 PM"; in Bangla "১:৩০ অপরাহ্ণ" (Bangla digits and the Bangla words for before and after noon). */
export function formatTimeLabel(time: string, locale: Locale): string {
	const moment = new Date(`1970-01-01T${time}:00Z`);
	if (locale !== 'bn') return new Intl.DateTimeFormat(DATE_LOCALE[locale], { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(moment);
	const clock = new Intl.DateTimeFormat(DATE_LOCALE.bn, { hour: 'numeric', minute: '2-digit', hourCycle: 'h12', timeZone: 'UTC' }).formatToParts(moment).filter((part) => part.type !== 'dayPeriod').map((part) => part.value).join('').trim();
	return `${clock} ${moment.getUTCHours() < NOON_HOUR ? BANGLA_PERIOD.morning : BANGLA_PERIOD.afternoon}`;
}

export type DayPeriod = 'morning' | 'afternoon' | 'evening';

const AFTERNOON_FROM_HOUR = 12;
const EVENING_FROM_HOUR = 17;

/** Morning before noon, afternoon until five, evening after. */
export function periodOf(time: string): DayPeriod {
	const hour = Number(time.slice(0, 2));
	if (hour < AFTERNOON_FROM_HOUR) return 'morning';
	return hour < EVENING_FROM_HOUR ? 'afternoon' : 'evening';
}

/** The times of a day in the order they are given, split into morning, afternoon and evening; an empty part is left out. */
export function slotsByPeriod(slots: readonly string[]): { period: DayPeriod; times: string[] }[] {
	const parts: DayPeriod[] = ['morning', 'afternoon', 'evening'];
	return parts.map((period) => ({ period, times: slots.filter((time) => periodOf(time) === period) })).filter((part) => part.times.length > 0);
}
