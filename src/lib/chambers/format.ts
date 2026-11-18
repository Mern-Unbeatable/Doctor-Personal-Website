import { formatTimeLabel } from '../booking/availability';
import type { Locale } from '../i18n/locale';
import type { WeeklySchedule } from './content';

/** Words for showing a chamber's days and hours, in the visitor's language. */

const INTL_LOCALE: Record<Locale, string> = { en: 'en-US', bn: 'bn-BD' };
const TO: Record<Locale, string> = { en: ' to ', bn: ' থেকে ' };
const BREAK: Record<Locale, string> = { en: 'break', bn: 'বিরতি' };
const RANGE_MIN_DAYS = 3;
/** 4 January 1970 was a Sunday, so day 0 is Sunday, as everywhere else in the site. */
const FIRST_SUNDAY = Date.UTC(1970, 0, 4);
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const dayName = (day: number, locale: Locale): string =>
	new Intl.DateTimeFormat(INTL_LOCALE[locale], { weekday: 'short', timeZone: 'UTC' }).format(new Date(FIRST_SUNDAY + day * MS_PER_DAY));

/** Splits sorted day numbers into runs of consecutive days. */
function runsOf(days: readonly number[]): number[][] {
	const runs: number[][] = [];
	for (const day of days) {
		const last = runs.at(-1);
		if (last && last.at(-1) === day - 1) last.push(day);
		else runs.push([day]);
	}
	return runs;
}

/** "Mon to Fri", "Sun, Sat" or "Mon to Wed, Sat": the days a chamber is open, in week order. */
export function describeDays(days: readonly number[], locale: Locale): string {
	const sorted = [...new Set(days)].sort((a, b) => a - b);
	return runsOf(sorted)
		.map((run) => (run.length >= RANGE_MIN_DAYS ? `${dayName(run[0]!, locale)}${TO[locale]}${dayName(run.at(-1)!, locale)}` : run.map((day) => dayName(day, locale)).join(', ')))
		.join(', ');
}

const range = (from: string, to: string, locale: Locale) => `${formatTimeLabel(from, locale)} - ${formatTimeLabel(to, locale)}`;

/** "11:00 AM - 7:00 PM": the opening hours alone. */
export const describeOpening = (schedule: WeeklySchedule, locale: Locale): string => range(schedule.from, schedule.to, locale);

/** "1:00 PM - 2:00 PM": the break, or an empty string when the chamber has none. */
export const describeBreak = (schedule: WeeklySchedule, locale: Locale): string =>
	schedule.breakFrom && schedule.breakTo ? range(schedule.breakFrom, schedule.breakTo, locale) : '';

/** The word for "break" in the visitor's language. */
export const breakWord = (locale: Locale): string => BREAK[locale];

/** "11:00 AM - 7:00 PM (break 1:00 PM - 2:00 PM)". */
export function describeHours(schedule: WeeklySchedule, locale: Locale): string {
	const pause = describeBreak(schedule, locale);
	return pause ? `${describeOpening(schedule, locale)} (${BREAK[locale]} ${pause})` : describeOpening(schedule, locale);
}
