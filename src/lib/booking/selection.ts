import { ONLINE_SCHEDULE, type Chamber, type WeeklySchedule } from '../chambers/content';

export type ConsultationType = 'offline' | 'online';

/** What the visitor has chosen so far. Empty strings mean "not chosen yet". */
export interface Selection {
	type: ConsultationType;
	chamberId: string;
	/** "YYYY-MM-DD" */
	date: string;
	/** "HH:MM" */
	time: string;
}

export type BookingProblems = Partial<Record<'chamber' | 'date' | 'time', true>>;

export const emptySelection = (type: ConsultationType = 'offline'): Selection => ({ type, chamberId: '', date: '', time: '' });

/** Each choice clears the ones that depend on it, so a date from another chamber can never be left behind. */
export const chooseType = (selection: Selection, type: ConsultationType): Selection => (selection.type === type ? selection : emptySelection(type));

export const chooseChamber = (selection: Selection, chamberId: string): Selection =>
	selection.chamberId === chamberId ? selection : { ...selection, chamberId, date: '', time: '' };

export const chooseDate = (selection: Selection, date: string): Selection => (selection.date === date ? selection : { ...selection, date, time: '' });

export const chooseTime = (selection: Selection, time: string): Selection => ({ ...selection, time });

const chamberOf = (selection: Selection, chambers: readonly Chamber[]): Chamber | undefined =>
	selection.type === 'offline' ? chambers.find((chamber) => chamber.id === selection.chamberId) : undefined;

/** The opening times that apply, or null while a chamber is still to be chosen. */
export function scheduleFor(selection: Selection, chambers: readonly Chamber[], onlineSchedule: WeeklySchedule = ONLINE_SCHEDULE): WeeklySchedule | null {
	if (selection.type === 'online') return onlineSchedule;
	return chamberOf(selection, chambers)?.schedule ?? null;
}

/** The fee that applies, or null while a chamber is still to be chosen. */
export function feeFor(selection: Selection, chambers: readonly Chamber[], onlineFee: string): string | null {
	if (selection.type === 'online') return onlineFee;
	return chamberOf(selection, chambers)?.offlineFee ?? null;
}

/** What is still missing before the request can be sent. An empty object means it is complete. */
export function bookingProblems(selection: Selection, chambers: readonly Chamber[]): BookingProblems {
	const problems: BookingProblems = {};
	if (selection.type === 'offline' && !chamberOf(selection, chambers)) problems.chamber = true;
	if (!selection.date) problems.date = true;
	if (!selection.time) problems.time = true;
	return problems;
}

/** The choices as plain English lines for the doctor, who reads them in the dashboard. */
export function describeBooking(selection: Selection, chambers: readonly Chamber[], onlineFee: string, phone: string): string {
	const chamber = chamberOf(selection, chambers);
	const lines = [
		`Consultation: ${selection.type === 'online' ? 'Online video' : 'Offline'}`,
		chamber ? `Chamber: ${chamber.name}, ${chamber.address}` : '',
		`Date and time: ${selection.date} ${selection.time}`,
		`Fee: ${feeFor(selection, chambers, onlineFee) ?? ''}`,
		phone.trim() ? `Phone: ${phone.trim()}` : '',
	];
	return lines.filter(Boolean).join('\n');
}

/**
 * The time the system gives a patient on its own: the first time of the day that is still free. Every appointment is 10
 * minutes and the times are in serial order, so the next patient always gets the next free serial and never overlaps
 * anyone. Empty when every time of the day is taken.
 */
export const nextFreeTime = (slots: readonly string[], taken: readonly string[]): string => slots.find((time) => !taken.includes(time)) ?? '';
