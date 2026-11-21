import { buildPdf } from '../export/pdf';
import type { PatientDocument } from './documents';

/**
 * The two example documents of the demonstration have no file behind them, so View and Download would have nothing
 * to open. This makes a small PDF for them on the spot, with a line that says it is an example. A document a patient
 * uploads is never touched: it keeps the real file.
 */
const SAMPLE_PREFIX = 'doc-sample-';
const BYTES_PER_CHUNK = 0x8000;

export const isSampleDocument = (doc: Pick<PatientDocument, 'id'>): boolean => doc.id.startsWith(SAMPLE_PREFIX);

const toBase64 = (bytes: Uint8Array): string => {
	let binary = '';
	for (let at = 0; at < bytes.length; at += BYTES_PER_CHUNK) binary += String.fromCharCode(...bytes.subarray(at, at + BYTES_PER_CHUNK));
	return btoa(binary);
};

const made = new Map<string, string>();

/** A data address for the example PDF of a sample document, made once and kept. */
export function sampleFileUrl(doc: Pick<PatientDocument, 'id' | 'name' | 'type' | 'patient' | 'uploadedAt'>): string {
	const kept = made.get(doc.id);
	if (kept) return kept;
	const uploaded = new Date(doc.uploadedAt).toISOString().slice(0, 10);
	const bytes = buildPdf(
		[
			{ kind: 'title', text: doc.name, subtitle: 'Example document for the demonstration' },
			{
				kind: 'fields',
				rows: [
					['Kind', doc.type],
					['Patient', doc.patient],
					['Uploaded', uploaded],
				],
			},
			{ kind: 'paragraph', text: 'This file was made by the demonstration, so there is something to open and download. A real document from a patient shows its own file here.' },
		],
		{ header: 'Example document', footer: 'Demonstration only' },
	);
	const url = `data:application/pdf;base64,${toBase64(bytes)}`;
	made.set(doc.id, url);
	return url;
}
