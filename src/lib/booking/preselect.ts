import type { Chamber } from '../chambers/content';
import { chooseChamber, emptySelection, type ConsultationType, type Selection } from './selection';

/** A place picked outside the form: on a chamber card, or by a link such as /book-appointment?chamber=popular-clinic. */
export interface BookingChoice {
	type: ConsultationType;
	chamberId: string;
}

/** The event a chamber card sends to the booking form on the same page. */
export const BOOKING_CHOICE_EVENT = 'booking-choice';
/** Sent by the booking form when its Offline / Online tab changes: the chamber cards then show that kind of place only. */
export const BOOKING_MODE_EVENT = 'booking-mode';
/** Kept on the window until the form has woken up (it loads when it is scrolled to). */
export const PENDING_CHOICE_KEY = '__bookingChoice';

/** The choice written in a link, or null when it names nothing that exists. */
export function choiceFromParams(params: URLSearchParams, chambers: readonly Chamber[]): BookingChoice | null {
	if (params.get('type') === 'online') return { type: 'online', chamberId: '' };
	if (params.get('type') === 'offline' && !params.get('chamber')) return { type: 'offline', chamberId: '' };
	const id = params.get('chamber');
	return id && chambers.some((chamber) => chamber.id === id) ? { type: 'offline', chamberId: id } : null;
}

/** The form's selection for a choice: the place is set, the date and the time are still to be chosen. */
export const selectionFromChoice = (choice: BookingChoice): Selection =>
	choice.type === 'online' ? emptySelection('online') : chooseChamber(emptySelection('offline'), choice.chamberId);
