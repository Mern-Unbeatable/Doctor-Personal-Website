/**
 * The doctor's chambers (places where patients are seen in person) and the online video service.
 * SAMPLE DATA kept in the front end until the backend exists. Every page that needs a chamber reads it from here,
 * so the names, addresses, fees and opening times are never written twice.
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

export const CHAMBERS: readonly Chamber[] = [
	{
		id: 'popular-clinic',
		name: 'Popular Clinic',
		address: '120 Market Street, San Francisco, CA',
		offlineFee: '৳800',
		schedule: { days: WEEKDAYS, from: '11:00', to: '19:00', slotMinutes: SLOT_MINUTES },
	},
	{
		id: 'city-care',
		name: 'City Care Chamber',
		address: '45 Mission Road, Oakland, CA',
		offlineFee: '৳1000',
		schedule: { days: [SUNDAY, SATURDAY], from: '10:00', to: '14:00', slotMinutes: SLOT_MINUTES },
	},
];

/** One fee for every online video consultation. */
export const ONLINE_CONSULTATION_FEE = '৳600';

/** Online video visits: Monday to Saturday. */
export const ONLINE_SCHEDULE: WeeklySchedule = {
	days: [...WEEKDAYS, SATURDAY],
	from: '09:00',
	to: '17:00',
	slotMinutes: SLOT_MINUTES,
};

export const getChamber = (id: string): Chamber | undefined => CHAMBERS.find((chamber) => chamber.id === id);
