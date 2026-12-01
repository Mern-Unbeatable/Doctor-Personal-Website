/**
 * Documents a patient uploads for the doctor (prescriptions, reports, pictures). MOCK: the file is read in the browser
 * and kept with the rest of the sample data; nothing is sent to a server.
 */

export const DOCUMENT_TYPES = ['prescription', 'report', 'document', 'image'] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const ALLOWED_MIME = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'] as const;

const BYTES_PER_KB = 1024;
const BYTES_PER_MB = BYTES_PER_KB * BYTES_PER_KB;
/** There is no limit on the size of an uploaded document. Only files that are small are also kept in the sample data (below). */
/** Files up to this size are also kept inside the sample data; bigger ones are kept as files (see file-store.ts). */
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
	/** Set when the doctor sent the document to the patient (a prescription, a report). Missing: the patient uploaded it. */
	from?: 'doctor';
}

export type FileCheck = { ok: true } | { ok: false; reason: 'type' | 'empty' | 'damaged' };

/** How many bytes from the start of a file say what kind it really is. A PDF may have a few bytes before its mark. */
export const HEADER_BYTES = 1024;

const PDF_MARK = [0x25, 0x50, 0x44, 0x46, 0x2d];

const startsWith = (bytes: Uint8Array, signature: readonly number[], at = 0): boolean => signature.every((byte, index) => bytes[at + index] === byte);

/** Does the start of the file match the kind it claims to be? A renamed or broken file does not open anywhere. */
export function matchesKind(bytes: Uint8Array, mime: string): boolean {
	if (mime === 'application/pdf') return bytes.some((_, at) => startsWith(bytes, PDF_MARK, at));
	if (mime === 'image/png') return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
	if (mime === 'image/jpeg') return startsWith(bytes, [0xff, 0xd8, 0xff]);
	if (mime === 'image/webp') return startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8);
	return false;
}

export function validateFile(file: FileFacts): FileCheck {
	if (!(ALLOWED_MIME as readonly string[]).includes(file.type)) return { ok: false, reason: 'type' };
	if (file.size <= 0) return { ok: false, reason: 'empty' };
	return { ok: true };
}

export const inferType = (file: FileFacts): DocumentType => (file.type.startsWith('image/') ? 'image' : 'document');

const withoutExtension = (fileName: string): string => fileName.replace(/\.[^.]+$/, '');

export function newDocument(input: { name: string; type: DocumentType; file: FileFacts; patient: string; dataUrl?: string; from?: 'doctor' }, now: number): PatientDocument {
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
		...(input.from ? { from: input.from } : {}),
	};
}

export const sortNewest = (list: readonly PatientDocument[]): PatientDocument[] => [...list].sort((a, b) => b.uploadedAt - a.uploadedAt);

export const canPreview = (doc: Pick<PatientDocument, 'mime' | 'dataUrl'>): boolean => Boolean(doc.dataUrl) && (doc.mime.startsWith('image/') || doc.mime === 'application/pdf');

/** "1.5 MB"; in Bangla, with Bangla digits and units ("১.৫ এমবি"). */
export function formatSize(bytes: number, dateLocale = 'en-US'): string {
	const bangla = dateLocale.startsWith('bn');
	const units = bangla ? BANGLA_SIZE_UNITS : SIZE_UNITS;
	const number = (value: number) => (bangla ? new Intl.NumberFormat('bn-BD', { useGrouping: false }).format(value) : String(value));
	if (bytes < BYTES_PER_KB) return `${number(bytes)} ${units.b}`;
	if (bytes < BYTES_PER_MB) return `${number(Math.round(bytes / BYTES_PER_KB))} ${units.kb}`;
	return `${number(Number((bytes / BYTES_PER_MB).toFixed(1)))} ${units.mb}`;
}

const SIZE_UNITS = { b: 'B', kb: 'KB', mb: 'MB' } as const;
const BANGLA_SIZE_UNITS = { b: 'বাইট', kb: 'কেবি', mb: 'এমবি' } as const;
