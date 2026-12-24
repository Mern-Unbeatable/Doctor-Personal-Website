import type { NotificationList, NotificationRecord } from '../api/backend';
import type { Audience, NotificationKind, PortalNotification } from '../portal/notifications';

const KINDS: readonly NotificationKind[] = ['document-uploaded', 'document-sent', 'prescription-ready', 'message'];

export type NotificationLanguage = 'en' | 'bn';

const asText = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

/** A string, or the page's language of `{ en, bn }`. The other language fills in when that one is empty. */
function inLanguage(value: unknown, language: NotificationLanguage): string | undefined {
	if (typeof value === 'string') return asText(value);
	if (!value || typeof value !== 'object') return undefined;
	const row = value as { en?: unknown; bn?: unknown };
	return language === 'bn' ? asText(row.bn) ?? asText(row.en) : asText(row.en) ?? asText(row.bn);
}

function field(record: NotificationRecord, key: string): unknown {
	const direct = (record as unknown as Record<string, unknown>)[key];
	if (direct !== undefined && direct !== null) return direct;
	return record.data && typeof record.data === 'object' ? record.data[key] : undefined;
}

/** A string on the notification, or the same name inside `data`. */
function pick(record: NotificationRecord, key: string): string | undefined {
	return asText(field(record, key));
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

type Envelope = { items?: unknown; unreadCount?: unknown; role?: unknown };

/** The list object, whether the backend sent it directly or as the one item of an array. */
function asEnvelope(value: unknown): Envelope | undefined {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
	const row = value as Envelope;
	if (Array.isArray(row.items) || typeof row.role === 'string' || typeof row.unreadCount === 'number') return row;
	return undefined;
}

/** The list from GET /api/notifications. An object, a one-item array of that object, or an array of rows. Items without an id are left out. */
export function notificationList(data: unknown): NotificationList {
	const record = asEnvelope(data) ?? (Array.isArray(data) ? asEnvelope(data[0]) : undefined);
	const raw = record ? (Array.isArray(record.items) ? record.items : []) : Array.isArray(data) ? data : [];
	const items = raw.filter((item): item is NotificationRecord => !!item && typeof item === 'object' && typeof (item as NotificationRecord).id === 'string' && (item as NotificationRecord).id !== '');
	const unreadCount = typeof record?.unreadCount === 'number' ? record.unreadCount : items.filter((item) => !notificationIsRead(item)).length;
	return { items, unreadCount, ...(typeof record?.role === 'string' ? { role: record.role } : {}) };
}

/** One notification from GET /api/notifications/{id}. The body is the row, or a one-item array of that row. */
export function notificationOne(data: unknown): NotificationRecord {
	const record = Array.isArray(data) ? data[0] : data;
	if (record && typeof record === 'object' && typeof (record as NotificationRecord).id === 'string' && (record as NotificationRecord).id !== '') return record as NotificationRecord;
	throw new Error('Notification not found.');
}

/** One API notification as the notifications panel already shows it. The list is already the signed-in person's, so `audience` is whoever is looking. `language` picks `en` or `bn` from `title` and `body`. */
export function clinicNotification(record: NotificationRecord, audience: Audience = 'doctor', language: NotificationLanguage = 'en'): PortalNotification {
	const documentId = pick(record, 'documentId');
	const documentName = pick(record, 'documentName') ?? pick(record, 'name');
	const patient = pick(record, 'patientPhone') ?? pick(record, 'phone') ?? pick(record, 'patient') ?? pick(record, 'patientName');
	const conversationId = pick(record, 'conversationId');
	const kind = knownKind(pick(record, 'type') ?? pick(record, 'kind')) ?? (conversationId ? 'message' : 'document-uploaded');
	const title = inLanguage(field(record, 'title'), language);
	const body = inLanguage(field(record, 'body'), language) ?? inLanguage(field(record, 'message'), language) ?? inLanguage(field(record, 'text'), language) ?? pick(record, 'content');
	const phrase = title && body && title !== body ? `${title}. ${body}` : body ?? title;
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
