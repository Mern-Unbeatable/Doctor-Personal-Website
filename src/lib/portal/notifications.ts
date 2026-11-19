import type { PatientDocument } from './documents';

export type Audience = 'patient' | 'doctor';
export type NotificationKind = 'document-uploaded' | 'prescription-ready' | 'message';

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
}

/** An upload tells the doctor and confirms to the patient. Both start unread. */
export function notifyUpload(doc: PatientDocument, now: number): PortalNotification[] {
	const base = { kind: 'document-uploaded' as const, at: now, read: false, documentId: doc.id, documentName: doc.name, patient: doc.patient };
	return [
		{ id: `ntf-${doc.id}-doctor`, for: 'doctor', ...base },
		{ id: `ntf-${doc.id}-patient`, for: 'patient', ...base },
	];
}

export const markRead = (list: readonly PortalNotification[], id: string): PortalNotification[] => list.map((item) => (item.id === id ? { ...item, read: true } : item));

export const markAllRead = (list: readonly PortalNotification[], audience: Audience): PortalNotification[] =>
	list.map((item) => (item.for === audience ? { ...item, read: true } : item));

export const removeNotification = (list: readonly PortalNotification[], id: string): PortalNotification[] => list.filter((item) => item.id !== id);

export const unreadCount = (list: readonly PortalNotification[], audience: Audience): number => list.filter((item) => item.for === audience && !item.read).length;

export const sortNotifications = (list: readonly PortalNotification[]): PortalNotification[] => [...list].sort((a, b) => b.at - a.at);
