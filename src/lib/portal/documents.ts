/**
 * Documents a patient uploads for the doctor (prescriptions, reports, pictures). MOCK: the file is read in the browser
 * and kept with the rest of the sample data; nothing is sent to a server.
 */

export const DOCUMENT_TYPES = ['prescription', 'report', 'document', 'image'] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const ALLOWED_MIME = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'] as const;

const BYTES_PER_KB = 1024;
const BYTES_PER_MB = BYTES_PER_KB * BYTES_PER_KB;
export const MAX_UPLOAD_BYTES = 5 * BYTES_PER_MB;
/** Larger files are listed but not kept for preview, because the browser can store only a few megabytes. */
export const MAX_PREVIEW_BYTES = BYTES_PER_MB;
const ID_RANDOM_LENGTH = 6;
const RADIX = 36;

export interface FileFacts {
	name: string;
	type: string;
	size: number;
}

export interface PatientDocument {
	id: string;
	/** What the patient calls it. */
	name: string;
	type: DocumentType;
	fileName: string;
	mime: string;
	size: number;
	uploadedAt: number;
	/** Who uploaded it: the phone number the patient signed in with. */
	patient: string;
	/** The file itself as a data address, when it is small enough to keep. */
	dataUrl?: string;
}

export type FileCheck = { ok: true } | { ok: false; reason: 'type' | 'size' | 'empty' };

export function validateFile(file: FileFacts): FileCheck {
	if (!(ALLOWED_MIME as readonly string[]).includes(file.type)) return { ok: false, reason: 'type' };
	if (file.size <= 0) return { ok: false, reason: 'empty' };
	if (file.size > MAX_UPLOAD_BYTES) return { ok: false, reason: 'size' };
	return { ok: true };
}

export const inferType = (file: FileFacts): DocumentType => (file.type.startsWith('image/') ? 'image' : 'document');

const withoutExtension = (fileName: string): string => fileName.replace(/\.[^.]+$/, '');

export function newDocument(input: { name: string; type: DocumentType; file: FileFacts; patient: string; dataUrl?: string }, now: number): PatientDocument {
	return {
		id: `doc-${now.toString(RADIX)}-${Math.random().toString(RADIX).slice(2, 2 + ID_RANDOM_LENGTH)}`,
		name: input.name.trim() || withoutExtension(input.file.name),
		type: input.type,
		fileName: input.file.name,
		mime: input.file.type,
		size: input.file.size,
		uploadedAt: now,
		patient: input.patient,
		...(input.dataUrl ? { dataUrl: input.dataUrl } : {}),
	};
}

export const sortNewest = (list: readonly PatientDocument[]): PatientDocument[] => [...list].sort((a, b) => b.uploadedAt - a.uploadedAt);

export const canPreview = (doc: Pick<PatientDocument, 'mime' | 'dataUrl'>): boolean => Boolean(doc.dataUrl) && (doc.mime.startsWith('image/') || doc.mime === 'application/pdf');

export function formatSize(bytes: number): string {
	if (bytes < BYTES_PER_KB) return `${bytes} B`;
	if (bytes < BYTES_PER_MB) return `${Math.round(bytes / BYTES_PER_KB)} KB`;
	return `${Number((bytes / BYTES_PER_MB).toFixed(1))} MB`;
}
