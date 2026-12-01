import { describe, expect, test } from 'vitest';
import { newDocument } from './documents';
import { notifyMessage, notifySent, unreadCount } from './notifications';
import { PORTAL_PATIENT_PHONE, isPortalPatient } from './patient';
import { SAMPLE_PORTAL, addDoctorUpload, addUpload, removeDocument, updateDocument, withMessages } from './store';
import { sendMessage } from './call';
import { readThread, unreadForDoctor, unreadInThread } from './threads';

const NOW = Date.UTC(2026, 10, 20, 9, 0);
const FILE = { name: 'rx.pdf', type: 'application/pdf', size: 1200 };
const sent = (type: 'prescription' | 'report') => newDocument({ name: 'Medicine list', type, file: FILE, patient: PORTAL_PATIENT_PHONE, from: 'doctor' }, NOW);

describe('the connected patient', () => {
	test('is the number the patient signs in with, in any way of writing it', () => {
		for (const phone of ['+8801680092067', '+880 1680 092067', '01680092067', '+880-1680-092067']) expect(isPortalPatient(phone), phone).toBe(true);
	});

	test('no other number is the connected patient', () => {
		for (const phone of ['+1 415 555 0142', '+8801680092066', '', '092067']) expect(isPortalPatient(phone), phone).toBe(false);
	});
});

describe('a document the doctor sends', () => {
	test('is marked as the doctor’s and belongs to the connected patient', () => {
		expect(sent('prescription')).toMatchObject({ from: 'doctor', patient: PORTAL_PATIENT_PHONE });
		expect(newDocument({ name: 'x', type: 'report', file: FILE, patient: '+880' }, NOW).from).toBeUndefined();
	});

	test('goes first in the documents and tells only the patient', () => {
		const doc = sent('prescription');
		const next = addDoctorUpload(SAMPLE_PORTAL, doc, NOW);
		expect(next.documents[0]).toBe(doc);
		expect(next.documents).toHaveLength(SAMPLE_PORTAL.documents.length + 1);
		expect(next.notifications[0]).toMatchObject({ for: 'patient', kind: 'prescription-ready', documentId: doc.id, read: false });
		expect(unreadCount(next.notifications, 'doctor')).toBe(unreadCount(SAMPLE_PORTAL.notifications, 'doctor'));
	});

	test('sent from the Patients list, it goes to the documents only: nothing in the chat', () => {
		const doc = sent('prescription');
		const next = addDoctorUpload(SAMPLE_PORTAL, doc, NOW);
		expect(next.documents[0]!.id).toBe(doc.id);
		expect(next.messages).toEqual(SAMPLE_PORTAL.messages);
		expect(next.notifications.filter((item) => item.kind === 'message')).toHaveLength(0);
	});

	test('sent from the chat, it is in the documents and in the chat, and a new message for the patient', () => {
		const doc = sent('prescription');
		const next = addDoctorUpload(SAMPLE_PORTAL, doc, NOW, { inChat: true });
		expect(next.documents[0]!.id).toBe(doc.id);
		const last = next.messages[next.messages.length - 1]!;
		expect(last).toMatchObject({ from: 'doctor', documentId: doc.id, documentName: 'Medicine list', patient: PORTAL_PATIENT_PHONE });
		expect(next.messages).toHaveLength(SAMPLE_PORTAL.messages.length + 1);
		expect(unreadInThread(next.messages, next.notifications, PORTAL_PATIENT_PHONE, 'patient')).toBe(1);
	});

	test('a patient’s upload on the Documents page stays out of the chat', () => {
		const doc = newDocument({ name: 'Sugar chart', type: 'report', file: FILE, patient: PORTAL_PATIENT_PHONE }, NOW);
		const added = addUpload(SAMPLE_PORTAL, doc, NOW);
		expect(added.documents[0]!.id).toBe(doc.id);
		expect(added.messages).toEqual(SAMPLE_PORTAL.messages);
		expect(unreadForDoctor(added.messages, added.notifications)).toBe(0);
	});

	test('a patient’s document sent in the chat is a card there and in Documents; deleting or renaming it follows', () => {
		const doc = newDocument({ name: 'Sugar chart', type: 'report', file: FILE, patient: PORTAL_PATIENT_PHONE }, NOW);
		const added = addUpload(SAMPLE_PORTAL, doc, NOW, { inChat: true });
		expect(added.documents[0]!.id).toBe(doc.id);
		expect(added.messages[added.messages.length - 1]).toMatchObject({ from: 'patient', documentId: doc.id, documentName: 'Sugar chart' });
		expect(unreadForDoctor(added.messages, added.notifications)).toBe(1);
		const renamed = updateDocument(added, doc.id, { name: 'Sugar log' });
		expect(renamed.messages[renamed.messages.length - 1]).toMatchObject({ documentName: 'Sugar log', text: 'Sent a document: Sugar log' });
		expect(removeDocument(renamed, doc.id).messages.map((message) => message.id)).toEqual(SAMPLE_PORTAL.messages.map((message) => message.id));
	});

	test('the first new message counts too, when the notification is saved a moment after it was written', () => {
		const written = sendMessage(SAMPLE_PORTAL.messages, 'Hello doctor', 'patient', NOW).map((message) => ({ ...message, patient: message.patient ?? PORTAL_PATIENT_PHONE }));
		const data = withMessages(SAMPLE_PORTAL, written, 'patient', PORTAL_PATIENT_PHONE, NOW + 7);
		expect(unreadForDoctor(data.messages, data.notifications)).toBe(1);
	});

	test('the unread number counts every new message, not the chats, and goes when the chat is opened', () => {
		let data = SAMPLE_PORTAL;
		for (let index = 0; index < 3; index++) {
			const next = sendMessage(data.messages, `Question ${index + 1}`, 'patient', NOW + index);
			data = withMessages(data, next.map((message) => ({ ...message, patient: message.patient ?? PORTAL_PATIENT_PHONE })), 'patient', PORTAL_PATIENT_PHONE, NOW + index);
		}
		expect(unreadForDoctor(data.messages, data.notifications)).toBe(3);
		const opened = { ...data, notifications: [...readThread(data.notifications, PORTAL_PATIENT_PHONE)] };
		expect(unreadForDoctor(opened.messages, opened.notifications)).toBe(0);
		// The doctor answers: the patient has one unread message, read when the patient opens the chat.
		const answered = withMessages(opened, sendMessage(opened.messages, 'Please come on Monday.', 'doctor', NOW + 10), 'doctor', PORTAL_PATIENT_PHONE, NOW + 10);
		expect(unreadInThread(answered.messages, answered.notifications, PORTAL_PATIENT_PHONE, 'patient')).toBe(1);
		const seen = readThread(answered.notifications, PORTAL_PATIENT_PHONE, 'patient');
		expect(unreadInThread(answered.messages, seen, PORTAL_PATIENT_PHONE, 'patient')).toBe(0);
	});

	test('a prescription says it is ready, any other kind says the doctor sent it', () => {
		expect(notifySent(sent('prescription'), NOW).kind).toBe('prescription-ready');
		expect(notifySent(sent('report'), NOW).kind).toBe('document-sent');
	});
});

describe('chat notifications', () => {
	test('a message tells the other side once, until that is read', () => {
		const first = notifyMessage([], 'patient', PORTAL_PATIENT_PHONE, NOW);
		expect(first).toHaveLength(1);
		expect(first[0]).toMatchObject({ for: 'patient', kind: 'message', read: false });
		expect(notifyMessage(first, 'patient', PORTAL_PATIENT_PHONE, NOW + 1)).toHaveLength(1);
		const read = first.map((item) => ({ ...item, read: true }));
		expect(notifyMessage(read, 'patient', PORTAL_PATIENT_PHONE, NOW + 2)).toHaveLength(2);
	});

	test('the doctor writing tells the patient, the patient writing tells the doctor', () => {
		const empty = { ...SAMPLE_PORTAL, messages: [], notifications: [] };
		const fromDoctor = withMessages(empty, sendMessage([], 'Take it twice a day', 'doctor', NOW), 'doctor', PORTAL_PATIENT_PHONE, NOW);
		expect(fromDoctor.notifications.map((item) => item.for)).toEqual(['patient']);
		const fromPatient = withMessages(empty, sendMessage([], 'Thank you', 'patient', NOW), 'patient', PORTAL_PATIENT_PHONE, NOW);
		expect(fromPatient.notifications.map((item) => item.for)).toEqual(['doctor']);
	});

	test('deleting a message tells nobody', () => {
		const one = withMessages({ ...SAMPLE_PORTAL, notifications: [] }, sendMessage([], 'Hi', 'doctor', NOW), 'doctor', PORTAL_PATIENT_PHONE, NOW);
		const none = withMessages(one, [], 'doctor', PORTAL_PATIENT_PHONE, NOW + 1);
		expect(none.messages).toEqual([]);
		expect(none.notifications).toEqual(one.notifications);
	});
});
