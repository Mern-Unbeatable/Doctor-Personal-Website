import { describe, expect, test } from 'vitest';
import { clinicNotification, notificationList, notificationOne } from './from-api';

describe('notification list from the API', () => {
	test('keeps the unread total and drops a row with no id', () => {
		const list = notificationList({
			role: 'CLINIC',
			unreadCount: 2,
			items: [{ id: 'n1', message: 'New document', read: false }, { message: 'no id' }, null],
		});
		expect(list.role).toBe('CLINIC');
		expect(list.unreadCount).toBe(2);
		expect(list.items).toHaveLength(1);
	});

	test('a one-item array is the list, and title and body are both languages', () => {
		const list = notificationList([
			{
				role: 'PATIENT',
				unreadCount: 1,
				items: [
					{
						id: '9b2019c4-dcfd-4638-915b-dec5d85c0270',
						type: 'GENERAL',
						title: { bn: 'নতুন বার্তা', en: 'New message' },
						body: { bn: 'Thank you for telling me. Please keep the daily log.', en: 'Thank you for telling me. Please keep the daily log.' },
						documentId: null,
						viewUrl: null,
						read: false,
						createdAt: '2026-12-15T04:50:21.571Z',
						createdAtText: 'Dec 15, 2026, 10:50 AM',
					},
				],
			},
		]);
		expect(list.role).toBe('PATIENT');
		expect(list.unreadCount).toBe(1);
		expect(list.items).toHaveLength(1);
		const item = clinicNotification(list.items[0]!, 'patient', 'bn');
		expect(item.read).toBe(false);
		expect(item.text).toBe('নতুন বার্তা. Thank you for telling me. Please keep the daily log.');
		expect(item.at).toBe(Date.parse('2026-12-15T04:50:21.571Z'));
		expect(item.documentId).toBeUndefined();
	});

	test('an array is a list, and unread is counted from the rows', () => {
		const list = notificationList([
			{ id: 'n1', isRead: false },
			{ id: 'n2', readAt: '2026-12-01T00:00:00.000Z' },
		]);
		expect(list.unreadCount).toBe(1);
		expect(list.items.map((item) => item.id)).toEqual(['n1', 'n2']);
	});
});

describe('one notification from GET /api/notifications/{id}', () => {
	test('a one-item array is the row, with both languages', () => {
		const record = notificationOne([
			{
				id: '9b2019c4-dcfd-4638-915b-dec5d85c0270',
				type: 'GENERAL',
				title: { bn: 'নতুন বার্তা', en: 'New message' },
				body: { bn: 'Thank you for telling me. Please keep the daily log.', en: 'Thank you for telling me. Please keep the daily log.' },
				documentId: null,
				viewUrl: null,
				read: false,
				createdAt: '2026-12-15T04:50:21.571Z',
				createdAtText: 'Dec 15, 2026, 10:50 AM',
			},
		]);
		expect(record.id).toBe('9b2019c4-dcfd-4638-915b-dec5d85c0270');
		expect(clinicNotification(record, 'patient').text).toBe('New message. Thank you for telling me. Please keep the daily log.');
	});

	test('a plain object is the row too', () => {
		expect(notificationOne({ id: 'n1', read: true }).id).toBe('n1');
	});
});

describe('one notification for the panel', () => {
	test('uses the message, the document, and isRead', () => {
		const item = clinicNotification({
			id: 'n1',
			message: 'New document uploaded by Karim: "Blood sugar report"',
			isRead: false,
			createdAt: '2026-10-18T09:30:00.000Z',
			documentId: 'doc-1',
			documentName: 'Blood sugar report',
			patientPhone: '+8801711111111',
			type: 'document-uploaded',
		});
		expect(item).toMatchObject({
			id: 'n1',
			for: 'doctor',
			kind: 'document-uploaded',
			read: false,
			documentId: 'doc-1',
			documentName: 'Blood sugar report',
			patient: '+8801711111111',
			text: 'New document uploaded by Karim: "Blood sugar report"',
			at: Date.parse('2026-10-18T09:30:00.000Z'),
		});
	});

	test('a document with no message still names that document, and readAt means it was read', () => {
		const item = clinicNotification({
			id: 'n2',
			type: 'DOCUMENT_UPLOADED',
			readAt: '2026-12-02T00:00:00.000Z',
			data: { documentId: 'doc-sample-lab', documentName: 'Blood sugar report', patientPhone: '+8801712345678' },
		});
		expect(item.text).toBeUndefined();
		expect(item.kind).toBe('document-uploaded');
		expect(item.read).toBe(true);
		expect(item.documentId).toBe('doc-sample-lab');
		expect(item.patient).toBe('+8801712345678');
	});

	test('a row with no words and no document still has a sentence', () => {
		expect(clinicNotification({ id: 'n3' }).text).toBe('Notification');
	});

	test('the patient page keeps the same row as the patient\'s', () => {
		expect(clinicNotification({ id: 'n4', type: 'prescription-ready', read: false, documentName: 'Prescription, October visit' }, 'patient').for).toBe('patient');
	});
});
