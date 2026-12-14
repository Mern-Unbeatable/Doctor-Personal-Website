import { describe, expect, test } from 'vitest';
import { documentKind, toCareDocument, withDocumentCards } from './documents';
import type { PatientDocumentRecord } from '../api/backend';

const record = (over: Partial<PatientDocumentRecord> = {}): PatientDocumentRecord => ({
	id: 'doc-1',
	name: 'Prescription, 12 November',
	type: 'PRESCRIPTION',
	typeText: 'Prescription',
	fileName: 'rx.pdf',
	mimeType: 'application/pdf',
	sizeBytes: 1200,
	sizeText: '1 KB',
	patientId: 'pat-1',
	uploadedAt: '2026-12-08T08:54:30.799Z',
	uploadedAtText: 'Dec 8, 2026',
	uploadedByPhone: '+8801712345678',
	viewUrl: '',
	downloadUrl: '',
	...over,
});

describe('document list fields', () => {
	test('the kind stays one of the four the form already shows', () => {
		expect(documentKind('PRESCRIPTION', 'Prescription')).toBe('prescription');
		expect(documentKind('DOCUMENT', 'Document')).toBe('document');
		expect(documentKind('', 'Medical report')).toBe('report');
		expect(documentKind('', 'Document image')).toBe('image');
	});

	test('a file the doctor sent is marked sent, and keeps the name, size and file name', () => {
		const doc = toCareDocument(record(), 'talhaaa', '+8801733333333');
		expect(doc).toMatchObject({ name: 'Prescription, 12 November', type: 'prescription', size: 1200, fileName: 'rx.pdf', patient: 'talhaaa', from: 'doctor' });
	});

	test('a file the patient uploaded is their own card, and one already in the chat is not added again', () => {
		const own = toCareDocument(record({ id: 'own', uploadedByPhone: '+8801733333333', name: 'ddddddd' }), 'talhaaa', '+8801733333333');
		const sent = toCareDocument(record(), 'talhaaa', '+8801733333333');
		const lines = withDocumentCards([{ id: 'msg-doc-doc-1', from: 'doctor', text: 'Sent a document: Prescription, 12 November', at: 1, documentId: 'doc-1' }], [sent, own], '+8801733333333');
		expect(lines).toHaveLength(2);
		expect(lines[1]).toMatchObject({ id: 'msg-doc-own', from: 'patient', documentId: 'own', documentName: 'ddddddd' });
	});
});
