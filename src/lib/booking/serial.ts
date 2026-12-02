import type { WeeklySchedule } from '../chambers/content';
import { slotsFor, weekdayOf } from './availability';

/**
 * Serial numbers. Every appointment takes 10 minutes (SLOT_MINUTES), so a chamber's day is a row of times from opening to
 * closing, and each time has a serial number in order: the first appointment of the day is serial 1, the next serial 2,
 * and so on. A time can be given to one patient only, so two bookings never overlap. A cancelled booking keeps its serial
 * (nobody else is given that time), so the times already given to other patients never move.
 */

/** Sent on the page when the server gave a time to someone else first, so the booking window can show the day again. */
export const BOOKING_TAKEN_EVENT = 'booking-slot-taken';

/** The id of the online video clinic among the places that can be booked. */
export const ONLINE_PLACE_ID = 'online';

/** A place that can be booked: a chamber or the online clinic, with its opening hours. */
export interface BookablePlace {
	id: string;
	name: string;
	schedule: WeeklySchedule;
}

/** The serial number of a time on a day (1 for the first appointment), or 0 when the time is not one of the day's appointment times. */
export const serialOf = (schedule: WeeklySchedule, time: string): number => slotsFor(schedule).indexOf(time) + 1;

/** The time of a serial number on a day, or undefined when the day has no such serial. */
export const timeOfSerial = (schedule: WeeklySchedule, serial: number): string | undefined => slotsFor(schedule)[serial - 1];

export const isOpenOn = (schedule: WeeklySchedule, date: string): boolean => schedule.days.includes(weekdayOf(date));

export interface DayBooking {
	/** How many appointments the day has. */
	total: number;
	/** The times already given to a patient (also cancelled ones), in order. */
	taken: string[];
	/** The times still free, in order. */
	free: string[];
	/** No time is left: the patient has to contact the compounder or the doctor. */
	full: boolean;
}

/** How a day stands, given the times that are taken. */
export function dayBooking(schedule: WeeklySchedule, takenTimes: readonly string[]): DayBooking {
	const slots = slotsFor(schedule);
	const taken = slots.filter((time) => takenTimes.includes(time));
	const free = slots.filter((time) => !takenTimes.includes(time));
	return { total: slots.length, taken, free, full: slots.length > 0 && free.length === 0 };
}

export type SlotProblem = 'closed' | 'not-a-time' | 'full' | 'taken';

/** What stops this time from being booked, or undefined when it is free. `takenTimes` are the times already given on that day. */
export function slotProblem(schedule: WeeklySchedule, date: string, time: string, takenTimes: readonly string[]): SlotProblem | undefined {
	if (!isOpenOn(schedule, date)) return 'closed';
	if (serialOf(schedule, time) === 0) return 'not-a-time';
	if (dayBooking(schedule, takenTimes).full) return 'full';
	return takenTimes.includes(time) ? 'taken' : undefined;
}

/** The words for a problem. `contact` says who to ask when the day is full. */
export function slotProblemText(problem: SlotProblem, place: BookablePlace, time: string, contact = 'the compounder or the doctor'): string {
	const { from, to } = place.schedule;
	switch (problem) {
		case 'closed':
			return `${place.name} is closed on that day. Please choose another date.`;
		case 'not-a-time':
			return `Choose one of the appointment times: every 10 minutes from ${from} to ${to}.`;
		case 'full':
			return `All the serial numbers for that day are taken. Please contact ${contact}.`;
		case 'taken':
			return `Serial ${serialOf(place.schedule, time)} (${time}) is already booked. Please choose another time.`;
	}
}
