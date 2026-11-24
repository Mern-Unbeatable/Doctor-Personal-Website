import { describe, expect, test } from 'vitest';
import { newDocument } from './documents';
import { notifyMessage, notifySent, unreadCount } from './notifications';
import { PORTAL_PATIENT_PHONE, isPortalPatient } from './patient';
import { SAMPLE_PORTAL, addDoctorUpload, addUpload, removeDocument, updateDocument, withMessages } from './store';
import { sendMessage } from './call';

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

	test('also leaves a message in the chat with that patient, so both sides see it was sent', () => {
		const doc = sent('prescription');
		const next = addDoctorUpload(SAMPLE_PORTAL, doc, NOW);
		const last = next.messages[next.messages.length - 1]!;
		expect(last).toMatchObject({ from: 'doctor', documentId: doc.id, documentName: 'Medicine list', patient: PORTAL_PATIENT_PHONE });
		expect(next.messages).toHaveLength(SAMPLE_PORTAL.messages.length + 1);
		// it is a chat message, not a "new message" notification: the patient has the document notification already
		expect(next.notifications.filter((item) => item.kind === 'message')).toHaveLength(0);
	});

	test('a patient’s upload also leaves a card in the chat; deleting or renaming the document follows', () => {
		const doc = newDocument({ name: 'Sugar chart', type: 'report', file: FILE, patient: PORTAL_PATIENT_PHONE }, NOW);
		const added = addUpload(SAMPLE_PORTAL, doc, NOW);
		expect(added.messages[added.messages.length - 1]).toMatchObject({ from: 'patient', documentId: doc.id, documentName: 'Sugar chart' });
		const renamed = updateDocument(added, doc.id, { name: 'Sugar log' });
		expect(renamed.messages[renamed.messages.length - 1]).toMatchObject({ documentName: 'Sugar log', text: 'Sent a document: Sugar log' });
		expect(removeDocument(renamed, doc.id).messages.map((message) => message.id)).toEqual(SAMPLE_PORTAL.messages.map((message) => message.id));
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
