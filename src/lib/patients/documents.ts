import type { PatientDocumentRecord } from '../api/backend';
import type { DocumentType, PatientDocument } from '../portal/documents';
import { samePhone } from '../dashboard/care';

/** The kind the document list already shows. */
export function documentKind(type: string, typeText: string): DocumentType {
	const value = `${type} ${typeText}`.toUpperCase();
	if (value.includes('PRESCRIPTION')) return 'prescription';
	if (value.includes('REPORT')) return 'report';
	if (value.includes('IMAGE')) return 'image';
	return 'document';
}

/** One backend document, in the shape the document list already draws. */
export function toCareDocument(record: PatientDocumentRecord, patientName: string, patientPhone: string): PatientDocument {
	const uploaded = Date.parse(record.uploadedAt);
	return {
		id: record.id,
		name: record.name || record.fileName,
		type: documentKind(record.type, record.typeText),
		fileName: record.fileName || record.name,
		mime: record.mimeType || 'application/octet-stream',
		size: typeof record.sizeBytes === 'number' ? record.sizeBytes : 0,
		uploadedAt: Number.isNaN(uploaded) ? Date.now() : uploaded,
		patient: patientName || patientPhone,
		from: samePhone(record.uploadedByPhone ?? '', patientPhone) ? undefined : 'doctor',
	};
}
