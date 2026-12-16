import type { NotificationList, NotificationRecord } from '../api/backend';
import type { Audience, NotificationKind, PortalNotification } from '../portal/notifications';

const KINDS: readonly NotificationKind[] = ['document-uploaded', 'document-sent', 'prescription-ready', 'message'];

const asText = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

/** A string on the notification, or the same name inside `data`. */
function pick(record: NotificationRecord, key: string): string | undefined {
	const direct = asText((record as Record<string, unknown>)[key]);
	if (direct) return direct;
	const nested = record.data;
	if (nested && typeof nested === 'object') return asText(nested[key]);
	return undefined;
}

function knownKind(value: string | undefined): NotificationKind | undefined {
	if (!value) return undefined;
	const key = value.trim().toLowerCase().replaceAll('_', '-');
	return KINDS.find((kind) => kind === key);
}

/** Read when the backend says so: `read`, `isRead`, or a `readAt` time. */
export function notificationIsRead(record: NotificationRecord): boolean {
	if (typeof record.read === 'boolean') return record.read;
	if (typeof record.isRead === 'boolean') return record.isRead;
	return typeof record.readAt === 'string' && record.readAt.trim() !== '';
}

/** The list from GET /api/notifications. An array is accepted too. Items without an id are left out. */
export function notificationList(data: unknown): NotificationList {
	const record = data && typeof data === 'object' && !Array.isArray(data) ? (data as { items?: unknown; unreadCount?: unknown; role?: unknown }) : undefined;
	const raw = Array.isArray(data) ? data : Array.isArray(record?.items) ? record.items : [];
	const items = raw.filter((item): item is NotificationRecord => !!item && typeof item === 'object' && typeof (item as NotificationRecord).id === 'string' && (item as NotificationRecord).id !== '');
	const unreadCount = typeof record?.unreadCount === 'number' ? record.unreadCount : items.filter((item) => !notificationIsRead(item)).length;
	return { items, unreadCount, ...(typeof record?.role === 'string' ? { role: record.role } : {}) };
}

/** One API notification as the notifications panel already shows it. The list is already the signed-in person's, so `audience` is whoever is looking. */
export function clinicNotification(record: NotificationRecord, audience: Audience = 'doctor'): PortalNotification {
	const documentId = pick(record, 'documentId');
	const documentName = pick(record, 'documentName') ?? pick(record, 'name');
	const patient = pick(record, 'patientPhone') ?? pick(record, 'phone') ?? pick(record, 'patient') ?? pick(record, 'patientName');
	const conversationId = pick(record, 'conversationId');
	const kind = knownKind(pick(record, 'type') ?? pick(record, 'kind')) ?? (conversationId ? 'message' : 'document-uploaded');
	const phrase = pick(record, 'message') ?? pick(record, 'body') ?? pick(record, 'text') ?? pick(record, 'content') ?? pick(record, 'title');
	const at = Date.parse(pick(record, 'createdAt') ?? '');
	const text = phrase ?? (documentName || (kind === 'message' && patient) ? undefined : 'Notification');
	return {
		id: record.id,
		for: audience,
		kind,
		at: Number.isNaN(at) ? Date.now() : at,
		read: notificationIsRead(record),
		...(documentId ? { documentId } : {}),
		...(documentName ? { documentName } : {}),
		...(patient ? { patient } : {}),
		...(text ? { text } : {}),
	};
}

/** The words for something that went wrong, in plain language. `status` is the backend's answer (0: it could not be reached). */
export function notificationProblemText(status: number, said: string): string {
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change notifications.';
	if (status === 404) return 'This notification no longer exists. The list will be refreshed.';
	if (status === 0) return 'The server cannot be reached. Please check your connection and try again.';
	return said || 'Something went wrong. Please try again.';
}
