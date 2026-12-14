import type { PatientDocumentRecord } from '../api/backend';
import type { ChatMessage } from '../portal/call';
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

/** A document as the chat card both sides already draw. The patient uploaded it unless the phone is someone else's. */
export function documentChatCard(doc: PatientDocument, patientPhone: string): ChatMessage {
	return {
		id: `msg-doc-${doc.id}`,
		from: doc.from === 'doctor' ? 'doctor' : 'patient',
		text: `Sent a document: ${doc.name}`,
		at: doc.uploadedAt,
		patient: patientPhone,
		documentId: doc.id,
		documentName: doc.name,
	};
}

/** The written lines plus one card per document. A card that is already in the lines is left as it is. */
export function withDocumentCards(lines: readonly ChatMessage[], docs: readonly PatientDocument[], patientPhone: string): ChatMessage[] {
	const seen = new Set(lines.map((line) => line.documentId).filter((id): id is string => Boolean(id)));
	const cards = docs.filter((doc) => !seen.has(doc.id)).map((doc) => documentChatCard(doc, patientPhone));
	return [...lines, ...cards].sort((a, b) => a.at - b.at);
}
