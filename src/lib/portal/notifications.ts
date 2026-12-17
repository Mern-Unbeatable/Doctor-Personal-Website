import type { PatientDocument } from './documents';
import { samePhone } from './patient';

export type Audience = 'patient' | 'doctor';
export type NotificationKind = 'document-uploaded' | 'document-sent' | 'prescription-ready' | 'message';

export interface PortalNotification {
	id: string;
	/** Whose list it is in. */
	for: Audience;
	kind: NotificationKind;
	at: number;
	read: boolean;
	documentId?: string;
	documentName?: string;
	/** The patient it is about. */
	patient?: string;
	/** Words from the API, when the notification is not one of the built-in kinds. */
	text?: string;
}

/** An upload tells the doctor and confirms to the patient. Both start unread. */
export function notifyUpload(doc: PatientDocument, now: number): PortalNotification[] {
	const base = { kind: 'document-uploaded' as const, at: now, read: false, documentId: doc.id, documentName: doc.name, patient: doc.patient };
	return [
		{ id: `ntf-${doc.id}-doctor`, for: 'doctor', ...base },
		{ id: `ntf-${doc.id}-patient`, for: 'patient', ...base },
	];
}

/** A document the doctor sends tells the patient: a prescription says it is ready, anything else says the doctor sent it. */
export function notifySent(doc: PatientDocument, now: number): PortalNotification {
	return { id: `ntf-${doc.id}-patient`, for: 'patient', kind: doc.type === 'prescription' ? 'prescription-ready' : 'document-sent', at: now, read: false, documentId: doc.id, documentName: doc.name, patient: doc.patient };
}

/**
 * A new chat message tells the other side. One unread "new message" per patient is enough: more messages before it is
 * read do not pile up more notifications.
 */
export function notifyMessage(list: readonly PortalNotification[], audience: Audience, patient: string, now: number): PortalNotification[] {
	if (list.some((item) => item.for === audience && item.kind === 'message' && !item.read && samePhone(item.patient ?? '', patient))) return [...list];
	return [{ id: `ntf-msg-${now}-${audience}`, for: audience, kind: 'message', at: now, read: false, patient }, ...list];
}

export const markRead = (list: readonly PortalNotification[], id: string): PortalNotification[] => list.map((item) => (item.id === id ? { ...item, read: true } : item));

export const markAllRead = (list: readonly PortalNotification[], audience: Audience): PortalNotification[] =>
	list.map((item) => (item.for === audience ? { ...item, read: true } : item));

export const removeNotification = (list: readonly PortalNotification[], id: string): PortalNotification[] => list.filter((item) => item.id !== id);

export const unreadCount = (list: readonly PortalNotification[], audience: Audience): number => list.filter((item) => item.for === audience && !item.read).length;

export const sortNotifications = (list: readonly PortalNotification[]): PortalNotification[] => [...list].sort((a, b) => b.at - a.at);
