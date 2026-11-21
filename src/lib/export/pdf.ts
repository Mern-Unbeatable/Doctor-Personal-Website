/**
 * A small PDF writer for the dashboard exports: A4 pages, a title, headings, label and value rows, paragraphs and
 * tables that continue on the next page. No library: the file is plain text in the PDF format, with the standard
 * Helvetica fonts. Those fonts hold Latin letters only, so any other letter is written as "?".
 */

export type PdfBlock =
	| { kind: 'title'; text: string; subtitle?: string }
	| { kind: 'heading'; text: string }
	| { kind: 'fields'; rows: readonly (readonly [label: string, value: string])[] }
	| { kind: 'paragraph'; text: string }
	| { kind: 'table'; columns: readonly { label: string; share: number }[]; rows: readonly (readonly string[])[] };

export interface PdfOptions {
	/** Small grey text at the top of every page. */
	header: string;
	/** Small grey text at the bottom left of every page, next to the page number. */
	footer: string;
}

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const MARGIN = 48;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
/** Where the first line starts, measured down from the top of the page. */
const TOP = MARGIN + 18;
const BOTTOM = MARGIN + 14;

const BODY = 10;
const SMALL = 8.5;
const HEADING = 13;
const TITLE = 20;
const LEADING = 1.35;
const BOLD_WIDER = 1.06;
const CELL_PAD = 5;
const ROW_GAP = 4;
const UNKNOWN_CHAR = 63;
const SPACE_WIDTH = 278;
const WIDTH_UNITS = 1000;
const TITLE_GAP = 10;
const HEADING_GAP = 8;
const HEADING_ROOM = 10;
const HEADING_RULE_OFFSET = 2;
const LABEL_SHARE = 0.3;
const HEADER_BASELINE = MARGIN - 4;
const HEADER_RULE = MARGIN + 2;
const FOOTER_BASELINE = PAGE_HEIGHT - MARGIN + 6;
const RULE_WIDTH = 0.5;

/** Helvetica letter widths for the characters from space (32) to tilde (126), in 1/1000 of the font size. */
const WIDTHS = [
	278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
	1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
	333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];

/** What the standard fonts can show: Latin-1 letters stay, line breaks and tabs become spaces, the rest becomes "?". */
export function pdfSafe(text: string): string {
	return [...text.normalize('NFC')]
		.map((char) => {
			const code = char.charCodeAt(0);
			if (code === 9 || code === 10 || code === 13) return ' ';
			return code >= 32 && code <= 255 && code !== 127 && !(code >= 128 && code <= 159) && char.length === 1 ? char : String.fromCharCode(UNKNOWN_CHAR);
		})
		.join('');
}

const charWidth = (char: string): number => WIDTHS[char.charCodeAt(0) - 32] ?? SPACE_WIDTH * 2;

export const textWidth = (text: string, size: number, bold = false): number =>
	([...text].reduce((sum, char) => sum + charWidth(char), 0) / WIDTH_UNITS) * size * (bold ? BOLD_WIDER : 1);

/** Breaks text into lines that fit `maxWidth`; a word that is wider than a line is cut. */
export function wrap(text: string, size: number, maxWidth: number, bold = false): string[] {
	const words = pdfSafe(text).split(' ').filter(Boolean);
	const lines: string[] = [];
	let line = '';
	const push = () => {
		if (line) lines.push(line);
		line = '';
	};
	for (const word of words) {
		let rest = word;
		while (textWidth(rest, size, bold) > maxWidth) {
			let cut = rest.length - 1;
			while (cut > 1 && textWidth(rest.slice(0, cut), size, bold) > maxWidth) cut -= 1;
			push();
			lines.push(rest.slice(0, cut));
			rest = rest.slice(cut);
		}
		const next = line ? `${line} ${rest}` : rest;
		if (textWidth(next, size, bold) <= maxWidth) line = next;
		else {
			push();
			line = rest;
		}
	}
	push();
	return lines.length > 0 ? lines : [''];
}

const escapeText = (text: string): string => text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
const num = (value: number): string => (Math.round(value * 100) / 100).toString();
const gray = (level: number): string => `${num(level)} ${num(level)} ${num(level)}`;

const INK = gray(0.1);
const MUTED = gray(0.45);
const RULE = gray(0.82);
const HEADER_FILL = gray(0.93);
const RIGHT_EDGE = MARGIN + CONTENT_WIDTH;

/** Draws one page of operations. y is measured from the top, and is turned into the PDF's bottom-up number here. */
class Page {
	readonly ops: string[] = [];

	text(value: string, x: number, top: number, size: number, options: { bold?: boolean; color?: string } = {}): void {
		this.ops.push(`BT /${options.bold ? 'F2' : 'F1'} ${num(size)} Tf ${options.color ?? INK} rg ${num(x)} ${num(PAGE_HEIGHT - top)} Td (${escapeText(value)}) Tj ET`);
	}

	rect(x: number, top: number, width: number, height: number, color: string): void {
		this.ops.push(`${color} rg ${num(x)} ${num(PAGE_HEIGHT - top - height)} ${num(width)} ${num(height)} re f`);
	}

	line(x1: number, x2: number, top: number, color = RULE): void {
		this.ops.push(`${color} RG ${RULE_WIDTH} w ${num(x1)} ${num(PAGE_HEIGHT - top)} m ${num(x2)} ${num(PAGE_HEIGHT - top)} l S`);
	}
}

/** The pages being filled, and where the next line goes. y is measured down from the top of the page. */
class Layout {
	readonly pages: Page[] = [new Page()];
	private y = TOP;

	private get page(): Page {
		return this.pages[this.pages.length - 1]!;
	}

	private newPage(): void {
		this.pages.push(new Page());
		this.y = TOP;
	}

	/** Starts a new page when the next `height` does not fit on this one. */
	private room(height: number): void {
		if (this.y + height > PAGE_HEIGHT - BOTTOM) this.newPage();
	}

	private lines(lines: string[], x: number, size: number, style: { bold?: boolean; color?: string } = {}): void {
		for (const line of lines) {
			this.room(size * LEADING);
			this.y += size;
			this.page.text(line, x, this.y, size, style);
			this.y += size * (LEADING - 1);
		}
	}

	title(block: Extract<PdfBlock, { kind: 'title' }>): void {
		this.lines(wrap(block.text, TITLE, CONTENT_WIDTH, true), MARGIN, TITLE, { bold: true });
		if (block.subtitle) this.lines(wrap(block.subtitle, BODY, CONTENT_WIDTH), MARGIN, BODY, { color: MUTED });
		this.y += TITLE_GAP;
	}

	heading(block: Extract<PdfBlock, { kind: 'heading' }>): void {
		this.y += HEADING_GAP;
		this.room(HEADING * LEADING + HEADING_ROOM);
		this.lines(wrap(block.text, HEADING, CONTENT_WIDTH, true), MARGIN, HEADING, { bold: true });
		this.page.line(MARGIN, RIGHT_EDGE, this.y + HEADING_RULE_OFFSET);
		this.y += HEADING_GAP;
	}

	paragraph(block: Extract<PdfBlock, { kind: 'paragraph' }>): void {
		this.lines(wrap(block.text, BODY, CONTENT_WIDTH), MARGIN, BODY);
		this.y += ROW_GAP;
	}

	fields(block: Extract<PdfBlock, { kind: 'fields' }>): void {
		const labelWidth = CONTENT_WIDTH * LABEL_SHARE;
		for (const [label, value] of block.rows) {
			const lines = wrap(value || '-', BODY, CONTENT_WIDTH - labelWidth);
			this.room(lines.length * BODY * LEADING + ROW_GAP);
			this.page.text(pdfSafe(label), MARGIN, this.y + BODY, BODY, { color: MUTED });
			this.lines(lines, MARGIN + labelWidth, BODY);
			this.y += ROW_GAP;
		}
	}

	table(block: Extract<PdfBlock, { kind: 'table' }>): void {
		const widths = block.columns.map((column) => column.share * CONTENT_WIDTH);
		const starts = widths.map((_, index) => MARGIN + widths.slice(0, index).reduce((sum, width) => sum + width, 0));
		this.tableHeading(block.columns, starts);
		for (const row of block.rows) this.tableRow(block.columns, row, widths, starts);
		this.y += ROW_GAP * 2;
	}

	private tableHeading(columns: readonly { label: string }[], starts: readonly number[]): void {
		const height = SMALL * LEADING + CELL_PAD * 2;
		this.room(height * 2);
		this.page.rect(MARGIN, this.y, CONTENT_WIDTH, height, HEADER_FILL);
		columns.forEach((column, index) => this.page.text(pdfSafe(column.label).toUpperCase(), starts[index]! + CELL_PAD, this.y + CELL_PAD + SMALL, SMALL, { bold: true, color: MUTED }));
		this.y += height;
	}

	private tableRow(columns: readonly { label: string }[], row: readonly string[], widths: readonly number[], starts: readonly number[]): void {
		const cells = row.map((cell, index) => wrap(cell || '-', BODY, widths[index]! - CELL_PAD * 2));
		const height = Math.max(...cells.map((lines) => lines.length)) * BODY * LEADING + CELL_PAD * 2;
		if (this.y + height > PAGE_HEIGHT - BOTTOM) {
			this.newPage();
			this.tableHeading(columns, starts);
		}
		cells.forEach((lines, index) => lines.forEach((line, lineIndex) => this.page.text(line, starts[index]! + CELL_PAD, this.y + CELL_PAD + BODY + lineIndex * BODY * LEADING, BODY)));
		this.y += height;
		this.page.line(MARGIN, RIGHT_EDGE, this.y);
	}
}

/** The small text on every page: a header with a line under it, and a footer with the page number. */
function addPageFurniture(pages: readonly Page[], options: PdfOptions): void {
	pages.forEach((page, index) => {
		page.text(pdfSafe(options.header), MARGIN, HEADER_BASELINE, SMALL, { color: MUTED });
		page.line(MARGIN, RIGHT_EDGE, HEADER_RULE);
		page.text(pdfSafe(options.footer), MARGIN, FOOTER_BASELINE, SMALL, { color: MUTED });
		const label = `Page ${index + 1} of ${pages.length}`;
		page.text(label, RIGHT_EDGE - textWidth(label, SMALL), FOOTER_BASELINE, SMALL, { color: MUTED });
	});
}

/** Lays the blocks out on pages and returns the finished PDF file. */
export function buildPdf(blocks: readonly PdfBlock[], options: PdfOptions): Uint8Array<ArrayBuffer> {
	const layout = new Layout();
	for (const block of blocks) {
		if (block.kind === 'title') layout.title(block);
		else if (block.kind === 'heading') layout.heading(block);
		else if (block.kind === 'paragraph') layout.paragraph(block);
		else if (block.kind === 'fields') layout.fields(block);
		else layout.table(block);
	}
	addPageFurniture(layout.pages, options);
	return serialize(layout.pages);
}

/** Numbers the objects, writes them in order and adds the table of byte positions the format asks for. */
function serialize(pages: readonly Page[]): Uint8Array<ArrayBuffer> {
	const FIRST_PAGE_OBJECT = 5;
	const objects: string[] = [];
	const pageIds = pages.map((_, index) => FIRST_PAGE_OBJECT + index * 2);
	objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
	objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;
	objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
	objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
	pages.forEach((current, index) => {
		const pageId = pageIds[index]!;
		const stream = current.ops.join('\n');
		objects[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageId + 1} 0 R >>`;
		objects[pageId + 1] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
	});

	let file = '%PDF-1.4\n';
	const offsets: number[] = [];
	for (let id = 1; id < objects.length; id += 1) {
		offsets[id] = file.length;
		file += `${id} 0 obj\n${objects[id]}\nendobj\n`;
	}
	const xref = file.length;
	file += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
	for (let id = 1; id < objects.length; id += 1) file += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
	file += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

	// Every character is Latin-1, so one character is one byte and the positions above are byte positions.
	return Uint8Array.from(file, (char) => char.charCodeAt(0));
}
