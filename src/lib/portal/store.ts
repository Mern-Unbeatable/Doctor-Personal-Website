import { appendCall, type CallRecord, type ChatMessage } from './call';
import type { PatientDocument } from './documents';
import { notifyMessage, notifySent, notifyUpload, type PortalNotification } from './notifications';
import type { PortalText } from './text';
import { threadMessages, withThread } from './threads';

/**
 * The sample data the patient dashboard and the doctor's Patient Care page share. MOCK: kept in this browser, so what a
 * patient uploads shows up for the doctor in the same browser. A server replaces `loadPortal` and `savePortal` later.
 */

export const PORTAL_STORAGE_KEY = 'mock-portal-data';
/** Sent on the page when the data is saved, so things that show a count (the menu badge) can update at once. */
export const PORTAL_CHANGED_EVENT = 'portal-change';

export interface PortalData {
	documents: PatientDocument[];
	notifications: PortalNotification[];
	messages: ChatMessage[];
	calls: CallRecord[];
}

export interface StorageLike {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
}

/** A fixed moment in 2026, so the examples read the same every time. */
const SAMPLE_AT = Date.UTC(2026, 9, 20, 9, 30);
const HOUR_MS = 60 * 60 * 1000;
const SAMPLE_PATIENT = '+8801712345678';
const SAMPLE_CALL_SECONDS = 540;

export const SAMPLE_PORTAL: PortalData = {
	documents: [
		{ id: 'doc-sample-rx', name: 'Prescription, October visit', type: 'prescription', fileName: 'prescription-october.pdf', mime: 'application/pdf', size: 184_320, uploadedAt: SAMPLE_AT, patient: SAMPLE_PATIENT },
		{ id: 'doc-sample-lab', name: 'Blood sugar report', type: 'report', fileName: 'blood-sugar.pdf', mime: 'application/pdf', size: 622_592, uploadedAt: SAMPLE_AT - 48 * HOUR_MS, patient: SAMPLE_PATIENT },
	],
	notifications: [
		{ id: 'ntf-sample-rx', for: 'patient', kind: 'prescription-ready', at: SAMPLE_AT, read: false, documentId: 'doc-sample-rx', documentName: 'Prescription, October visit', patient: SAMPLE_PATIENT },
		{ id: 'ntf-sample-lab', for: 'doctor', kind: 'document-uploaded', at: SAMPLE_AT - 48 * HOUR_MS, read: true, documentId: 'doc-sample-lab', documentName: 'Blood sugar report', patient: SAMPLE_PATIENT },
	],
	messages: [
		{ id: 'msg-sample-1', from: 'patient', text: 'Good morning doctor. My sugar reading was a little high yesterday.', at: SAMPLE_AT - 3 * HOUR_MS },
		{ id: 'msg-sample-2', from: 'doctor', text: 'Thank you for telling me. Please keep the daily log and we will look at it on your next visit.', at: SAMPLE_AT - 2 * HOUR_MS },
	],
	calls: [{ id: 'call-sample-1', mode: 'video', startedAt: SAMPLE_AT - 72 * HOUR_MS, durationSec: SAMPLE_CALL_SECONDS, with: 'Dr. Thomas' }],
};

/** Where a document was sent from. Only one sent in the chat shows in the chat (as a card) and counts as a new message. */
export interface UploadOptions {
	inChat?: boolean;
}

/** A document card in the chat, for a document sent from the chat. */
const chatCard = (doc: PatientDocument, from: 'patient' | 'doctor', now: number): ChatMessage => ({
	id: `msg-doc-${doc.id}`,
	from,
	text: `Sent a document: ${doc.name}`,
	at: now,
	patient: doc.patient,
	documentId: doc.id,
	documentName: doc.name,
});

/**
 * A new upload goes first in the documents (every document is listed there, wherever it was sent from), with its two
 * notifications. Sent from the chat, it is also a card in the chat and a new message for the doctor.
 */
export const addUpload = (data: PortalData, doc: PatientDocument, now: number, { inChat = false }: UploadOptions = {}): PortalData => {
	const notifications = [...notifyUpload(doc, now), ...data.notifications];
	return {
		...data,
		documents: [doc, ...data.documents],
		notifications: inChat ? notifyMessage(notifications, 'doctor', doc.patient, now) : notifications,
		messages: inChat ? withThread(data.messages, doc.patient, [...threadMessages(data.messages, doc.patient), chatCard(doc, 'patient', now)]) : data.messages,
	};
};

/**
 * A document the doctor sends goes first in the documents, and the patient is told. Sent from the chat, it is also a card
 * in the chat with that patient and a new message for them.
 */
export const addDoctorUpload = (data: PortalData, doc: PatientDocument, now: number, { inChat = false }: UploadOptions = {}): PortalData => {
	const notifications = [notifySent(doc, now), ...data.notifications];
	return {
		...data,
		documents: [doc, ...data.documents],
		notifications: inChat ? notifyMessage(notifications, 'patient', doc.patient, now) : notifications,
		messages: inChat ? withThread(data.messages, doc.patient, [...threadMessages(data.messages, doc.patient), chatCard(doc, 'doctor', now)]) : data.messages,
	};
};

/** The messages after one side wrote, with the other side told. */
export const withMessages = (data: PortalData, next: readonly ChatMessage[], from: 'patient' | 'doctor', patient: string, now: number): PortalData => {
	if (next.length <= data.messages.length) return { ...data, messages: [...next] };
	// The notification carries the new message's own time, so the count of unread messages starts at that message.
	const known = new Set(data.messages.map((message) => message.id));
	const added = next.filter((message) => !known.has(message.id)).map((message) => message.at);
	const at = added.length > 0 ? Math.min(now, ...added) : now;
	return { ...data, messages: [...next], notifications: notifyMessage(data.notifications, from === 'patient' ? 'doctor' : 'patient', patient, at) };
};

/**
 * A call that really took place: it goes in the call history and in the chat with that patient as a card (like a messaging
 * app), so the doctor and the patient can both see who called, for how long, and call again. No notification: the person
 * was on the call.
 */
export const withCall = (data: PortalData, record: CallRecord, from: 'patient' | 'doctor', patient: string): PortalData => {
	const card: ChatMessage = {
		id: `msg-${record.id}`,
		from,
		text: `${record.mode === 'video' ? 'Video' : 'Audio'} call`,
		at: record.startedAt + record.durationSec * 1000,
		call: { mode: record.mode, durationSec: record.durationSec },
	};
	return { ...data, calls: appendCall(data.calls, record), messages: withThread(data.messages, patient, [...threadMessages(data.messages, patient), card]) };
};

/** A deleted document goes, and so do the notifications and the chat cards about it (they would open nothing). */
export const removeDocument = (data: PortalData, id: string): PortalData => ({
	...data,
	documents: data.documents.filter((doc) => doc.id !== id),
	notifications: data.notifications.filter((item) => item.documentId !== id),
	messages: data.messages.filter((message) => message.documentId !== id),
});

/** What can be changed on a document after it is uploaded. A new file brings its own name, kind, size and (when small) data. */
export type DocumentChanges = Partial<Pick<PatientDocument, 'name' | 'type' | 'fileName' | 'mime' | 'size' | 'uploadedAt' | 'dataUrl'>>;

/** One document changed: the patient's own words for it, and the notifications about it follow its new name. */
export function updateDocument(data: PortalData, id: string, changes: DocumentChanges): PortalData {
	return {
		...data,
		documents: data.documents.map((doc) => {
			if (doc.id !== id) return doc;
			const next = { ...doc, ...changes };
			if ('dataUrl' in changes && changes.dataUrl === undefined) delete next.dataUrl;
			return next;
		}),
		notifications: changes.name === undefined ? data.notifications : data.notifications.map((item) => (item.documentId === id ? { ...item, documentName: changes.name } : item)),
		messages: changes.name === undefined ? data.messages : data.messages.map((message) => (message.documentId === id ? { ...message, documentName: changes.name, text: `Sent a document: ${changes.name}` } : message)),
	};
}

/** The words of each sample item, by its id, as they are called in the dashboard text. */
const SAMPLE_WORDS = {
	'doc-sample-rx': 'sample.doc.rx',
	'doc-sample-lab': 'sample.doc.lab',
	'msg-sample-1': 'sample.msg.1',
	'msg-sample-2': 'sample.msg.2',
} as const;

/** The stored name of each sample document: only a sample that still has it is shown in the page's language; a renamed one keeps the patient's name. */
const STOCK_NAMES = new Map(SAMPLE_PORTAL.documents.map((doc) => [doc.id, doc.name]));
const isStock = (id: string | undefined, name: string | undefined): boolean => id !== undefined && STOCK_NAMES.get(id) === name;

const sampleWords = (text: PortalText, id: string | undefined): string | undefined => {
	const key = id === undefined ? undefined : SAMPLE_WORDS[id as keyof typeof SAMPLE_WORDS];
	return key ? text[key] : undefined;
};

/**
 * The sample documents and messages, written in the language of the page. They are stored in English; only what is
 * shown changes. Anything the patient added keeps the patient's own words.
 */
export const localizeSample = (data: PortalData, text: PortalText): PortalData => ({
	...data,
	documents: data.documents.map((doc) => ({ ...doc, name: (isStock(doc.id, doc.name) ? sampleWords(text, doc.id) : undefined) ?? doc.name })),
	notifications: data.notifications.map((item) => ({ ...item, documentName: (isStock(item.documentId, item.documentName) ? sampleWords(text, item.documentId) : undefined) ?? item.documentName })),
	messages: data.messages.map((message) => ({ ...message, text: sampleWords(text, message.id) ?? message.text })),
});

const isList = (value: unknown): value is unknown[] => Array.isArray(value);

function isPortalData(value: unknown): value is PortalData {
	const data = value as Partial<PortalData> | null;
	return !!data && isList(data.documents) && isList(data.notifications) && isList(data.messages) && isList(data.calls);
}

export function loadPortal(storage: StorageLike): PortalData {
	try {
		const text = storage.getItem(PORTAL_STORAGE_KEY);
		if (text === null) return SAMPLE_PORTAL;
		const parsed: unknown = JSON.parse(text);
		return isPortalData(parsed) ? parsed : SAMPLE_PORTAL;
	} catch {
		return SAMPLE_PORTAL;
	}
}

export function savePortal(storage: StorageLike, data: PortalData): void {
	try {
		storage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(data));
		if (typeof window !== 'undefined') window.dispatchEvent(new Event(PORTAL_CHANGED_EVENT));
	} catch {
		/* storage full or blocked: the change is simply not remembered */
	}
}
