/**
 * The doctor's chambers (places where patients are seen in person) and the online video service.
 * The chambers themselves are kept by the backend (see ./backend.ts); this file has their shape and the online clinic's sample data.
 */

/** When appointments can be booked. Times are 24-hour "HH:MM"; days are 0 (Sunday) to 6 (Saturday). */
export interface WeeklySchedule {
	days: readonly number[];
	from: string;
	to: string;
	/** How long each appointment is. Fixed for the whole site (SLOT_MINUTES); the dashboard does not ask for it. */
	slotMinutes: number;
}

/** A picture of the chamber, uploaded in the dashboard. */
export interface ChamberPhoto {
	src: string;
	alt: string;
	width: number;
	height: number;
}

export interface Chamber {
	id: string;
	name: string;
	/** The English name in any language: an Offline fee plan is matched to its chamber by it. */
	nameEn?: string;
	address: string;
	/** Shown on the chamber card. Optional: a chamber without one simply has no picture. */
	image?: ChamberPhoto;
	/** Fee for an in-person consultation here, with the currency sign. */
	offlineFee: string;
	schedule: WeeklySchedule;
	/** What the hospital takes from each payment: nothing, a fixed amount for each patient, or a percentage (see finance/charge.ts). */
	chargeType?: 'none' | 'fixed' | 'percent';
	/** The amount (fixed) or the percentage. Private: it is never sent to the public website. */
	hospitalCharge?: string;
}

const SUNDAY = 0;
const MONDAY = 1;
const FRIDAY = 5;
const SATURDAY = 6;
const WEEKDAYS = [MONDAY, 2, 3, 4, FRIDAY];
/** Every patient gets 10 minutes: the default length of an appointment, the same in every chamber and online. */
export const SLOT_MINUTES = 10;

/** One fee for every online video consultation. */
export const ONLINE_CONSULTATION_FEE = '৳600';

/** Online video visits: Monday to Saturday. */
export const ONLINE_SCHEDULE: WeeklySchedule = {
	days: [...WEEKDAYS, SATURDAY],
	from: '09:00',
	to: '17:00',
	slotMinutes: SLOT_MINUTES,
};

