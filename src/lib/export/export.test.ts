import { describe, expect, test } from 'vitest';
import type { Patient } from '../store/collections';
import { exportDate, fileSlug, listFileName, patientListPdf, patientRecordPdf, recordFileName } from './patients';
import { buildPdf, pdfSafe, textWidth, wrap } from './pdf';

const NOW = new Date('2026-11-21T10:00:00Z');
const OPTIONS = { header: 'Dr. Thomas', footer: 'Private' };

const patient = (overrides: Partial<Patient> = {}): Patient => ({
	id: 'pat-1',
	name: 'Stacy Mitchell',
	age: 34,
	gender: 'Female',
	phone: '+1 415 555 0142',
	email: '',
	condition: 'Type 2 diabetes',
	notes: '',
	visits: 12,
	lastVisit: '2026-11-13',
	...overrides,
});

const asText = (bytes: Uint8Array): string => Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');

describe('pdf', () => {
	test('a file starts as a PDF, ends cleanly and points at its own table of positions', () => {
		const text = asText(buildPdf([{ kind: 'title', text: 'Hello' }], OPTIONS));
		expect(text.startsWith('%PDF-1.4')).toBe(true);
		expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
		const position = Number(/startxref\n(\d+)/.exec(text)![1]);
		expect(text.slice(position, position + 4)).toBe('xref');
		expect(text).toContain('(Hello) Tj');
	});

	test('every object sits at the position the table says', () => {
		const text = asText(buildPdf([{ kind: 'title', text: 'Hello' }], OPTIONS));
		const start = text.indexOf('xref\n');
		const entries = [...text.slice(start).matchAll(/(\d{10}) 00000 n /g)].map((match) => Number(match[1]));
		entries.forEach((offset, index) => expect(text.slice(offset, offset + `${index + 1} 0 obj`.length)).toBe(`${index + 1} 0 obj`));
	});

	test('brackets and backslashes in the text cannot break the file', () => {
		const text = asText(buildPdf([{ kind: 'paragraph', text: 'a (b) c \\ d' }], OPTIONS));
		expect(text).toContain('a \\(b\\) c \\\\ d');
	});

	test('letters the font does not have become a question mark', () => {
		expect(pdfSafe('Rahim আহমেদ')).toBe('Rahim ?????');
		expect(pdfSafe('José')).toBe('José');
		expect(pdfSafe('a\nb\tc')).toBe('a b c');
	});

	test('long text wraps inside the width, and a very long word is cut', () => {
		const lines = wrap('one two three four five six seven eight nine ten', 10, 80);
		expect(lines.length).toBeGreaterThan(1);
		for (const line of lines) expect(textWidth(line, 10)).toBeLessThanOrEqual(80);
		const cut = wrap('x'.repeat(200), 10, 80);
		expect(cut.length).toBeGreaterThan(1);
		for (const line of cut) expect(textWidth(line, 10)).toBeLessThanOrEqual(80);
	});

	test('a long table continues on more pages, with its heading on each', () => {
		const rows = Array.from({ length: 120 }, (_, index) => [`Patient ${index}`, 'x']);
		const text = asText(buildPdf([{ kind: 'table', columns: [{ label: 'Name', share: 0.7 }, { label: 'Other', share: 0.3 }], rows }], OPTIONS));
		const pages = Number(/\/Count (\d+)/.exec(text)![1]);
		expect(pages).toBeGreaterThan(1);
		expect(text.match(/\(NAME\) Tj/g)).toHaveLength(pages);
		expect(text).toContain(`Page ${pages} of ${pages}`);
	});
});

describe('patient exports', () => {
	test('the list holds every patient and says how many', () => {
		const text = asText(patientListPdf([patient(), patient({ id: 'pat-2', name: 'Amy Dunham', lastVisit: '' })], 'Dr. Thomas', NOW));
		expect(text).toContain('(Stacy Mitchell) Tj');
		expect(text).toContain('(Amy Dunham) Tj');
		expect(text).toContain('(2 patients. Made on Nov 21, 2026.) Tj');
	});

	test('one patient shows the contact, the care and the notes, and an empty value is a dash', () => {
		const text = asText(patientRecordPdf(patient({ notes: 'Needs a check in March.' }), 'Dr. Thomas', NOW));
		expect(text).toContain('(Stacy Mitchell) Tj');
		expect(text).toContain('(34 years, Female) Tj');
		expect(text).toContain('(Type 2 diabetes) Tj');
		// brackets are written with a backslash in front of them in a PDF
		expect(text).toContain(String.raw`(Offline \(chamber\)) Tj`);
		expect(asText(patientRecordPdf(patient({ visitType: 'online' }), 'Dr. Thomas', NOW))).toContain(String.raw`(Online \(video\)) Tj`);
		expect(text).toContain('(Needs a check in March.) Tj');
		expect(text).toContain('(-) Tj');
		expect(asText(patientRecordPdf(patient(), 'Dr. Thomas', NOW))).toContain('(No notes.) Tj');
	});

	test('a file name has only safe letters', () => {
		expect(fileSlug('Stacy Mitchell')).toBe('stacy-mitchell');
		expect(fileSlug('../../etc "x"')).toBe('etc-x');
		expect(fileSlug('আহমেদ')).toBe('patient');
		expect(listFileName(NOW)).toBe('patients-2026-11-21.pdf');
		expect(recordFileName(patient(), NOW)).toBe('patient-stacy-mitchell-2026-11-21.pdf');
	});

	test('a date is written in words, and a missing date is a dash', () => {
		expect(exportDate('2026-11-13')).toBe('Nov 13, 2026');
		expect(exportDate('')).toBe('-');
	});
});
