import type { ChatMessage } from './call';
import type { PortalNotification } from './notifications';
import { PORTAL_PATIENT_PHONE, samePhone } from './patient';

/**
 * The doctor's chat is one conversation (a "thread") per patient. Every message belongs to a patient by phone number; an
 * older message with no number belongs to the connected patient (see patient.ts). A patient shows in the doctor's list as
 * soon as they have a message, and stays there.
 */

export interface Thread {
	/** The patient's phone number, as it was first written. */
	patient: string;
	/** The patient's name when the clinic has the number, otherwise the number. */
	name: string;
	messages: ChatMessage[];
	last: ChatMessage;
	/** How many of the patient's messages the doctor has not opened yet. */
	unread: number;
}

export const patientOf = (message: ChatMessage): string => message.patient ?? PORTAL_PATIENT_PHONE;

/** The messages of one patient, oldest first. */
export const threadMessages = (messages: readonly ChatMessage[], patient: string): ChatMessage[] => messages.filter((message) => samePhone(patientOf(message), patient));

/** All messages after one patient's thread was changed. Every message of the thread carries the patient's number. */
export const withThread = (messages: readonly ChatMessage[], patient: string, next: readonly ChatMessage[]): ChatMessage[] =>
	[...messages.filter((message) => !samePhone(patientOf(message), patient)), ...next.map((message) => ({ ...message, patient: message.patient ?? patient }))].sort((a, b) => a.at - b.at);

type Side = 'doctor' | 'patient';

/** Does this side (the doctor by default) have a new-message notification about this patient that is not read yet? */
export const hasUnreadMessage = (notifications: readonly PortalNotification[], patient: string, side: Side = 'doctor'): boolean =>
	notifications.some((item) => item.for === side && item.kind === 'message' && !item.read && samePhone(item.patient ?? '', patient));

/** Opening a patient's chat reads this side's new-message notification about that patient. The same list comes back when there is none. */
export function readThread(notifications: readonly PortalNotification[], patient: string, side: Side = 'doctor'): readonly PortalNotification[] {
	if (!hasUnreadMessage(notifications, patient, side)) return notifications;
	return notifications.map((item) => (item.for === side && item.kind === 'message' && samePhone(item.patient ?? '', patient) ? { ...item, read: true } : item));
}

/**
 * How many messages in one chat this side has not read: the other side's messages since this side last wrote, from the
 * first one not read yet on (the unread "new message" notification is made by that first message and carries its time).
 * Call cards are not messages.
 */
export function unreadInThread(messages: readonly ChatMessage[], notifications: readonly PortalNotification[], patient: string, side: Side): number {
	const pending = notifications.filter((item) => item.for === side && item.kind === 'message' && !item.read && samePhone(item.patient ?? '', patient));
	if (pending.length === 0) return 0;
	const since = Math.min(...pending.map((item) => item.at));
	const sorted = threadMessages(messages, patient).sort((a, b) => a.at - b.at);
	const lastOwn = sorted.map((message) => message.from).lastIndexOf(side);
	const sinceOwn = sorted.slice(lastOwn + 1).filter((message) => message.from !== side && !message.call);
	// An answer read earlier (before the first unread one) is not counted again.
	const fresh = sinceOwn.filter((message) => message.at >= since);
	return fresh.length > 0 ? fresh.length : sinceOwn.length;
}

/** All the messages the doctor has not read, across every patient: the number on Messages in the menu. */
export const unreadForDoctor = (messages: readonly ChatMessage[], notifications: readonly PortalNotification[]): number =>
	threadsOf(messages, notifications, () => undefined).reduce((sum, thread) => sum + thread.unread, 0);

/** The patients who have a message, the one written to most recently first. */
export function threadsOf(messages: readonly ChatMessage[], notifications: readonly PortalNotification[], nameOf: (phone: string) => string | undefined): Thread[] {
	const groups: { patient: string; messages: ChatMessage[] }[] = [];
	for (const message of messages) {
		const patient = patientOf(message);
		const group = groups.find((item) => samePhone(item.patient, patient));
		if (group) group.messages.push(message);
		else groups.push({ patient, messages: [message] });
	}
	return groups
		.map(({ patient, messages: list }): Thread => {
			const sorted = [...list].sort((a, b) => a.at - b.at);
			const last = sorted[sorted.length - 1]!;
			return { patient, name: nameOf(patient) ?? patient, messages: sorted, last, unread: unreadInThread(sorted, notifications, patient, 'doctor') };
		})
		.sort((a, b) => b.last.at - a.last.at);
}
