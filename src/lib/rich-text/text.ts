/**
 * Rich text helpers that need no library, so the browser and the server can both use them.
 *
 * A long text field may hold either plain text (every record saved before the editor existed) or HTML from the editor.
 * HTML always starts with one of the editor's block tags, so the first tag tells the two apart.
 */

export type RichVariant = 'full' | 'mini';

const BLOCK_START = /^\s*<(p|h2|h3|ul|ol|blockquote|img)[\s>/]/i;

/** True when the value came from the editor (HTML), false for plain text. */
export function isRichHtml(value: unknown): boolean {
	return typeof value === 'string' && BLOCK_START.test(value);
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };

function decodeEntities(text: string): string {
	return text.replace(/&(#\d+|#x[\da-f]+|[a-z]+\d*);/gi, (whole, name: string) => {
		const lower = name.toLowerCase();
		if (lower in ENTITIES) return ENTITIES[lower]!;
		if (lower.startsWith('#x')) return String.fromCodePoint(Number.parseInt(lower.slice(2), 16));
		if (lower.startsWith('#')) return String.fromCodePoint(Number.parseInt(lower.slice(1), 10));
		return whole;
	});
}

/**
 * The words of a value without any markup: for list columns, page descriptions, excerpts and the assistant.
 * Plain text comes back as it is (only trimmed).
 */
export function plainText(value: unknown): string {
	if (typeof value !== 'string') return '';
	if (!isRichHtml(value)) return value.trim();
	const spaced = value
		.replace(/<br\s*\/?>/gi, ' ')
		// a closing block tag (or a list item) ends a sentence-like piece: keep a space between pieces
		.replace(/<\/(p|h2|h3|li|blockquote|ul|ol)>/gi, ' ')
		.replace(/<[^>]*>/g, '');
	return decodeEntities(spaced).replace(/\s+/g, ' ').trim();
}

/** Empty HTML such as `<p></p>` counts as empty, so a required field cannot be saved blank. A picture alone is content. */
export function isRichEmpty(value: unknown): boolean {
	if (typeof value !== 'string') return true;
	if (isRichHtml(value)) return plainText(value) === '' && !/<img\s/i.test(value);
	return value.trim() === '';
}

const escapeHtml = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Old plain text, opened in the editor: each line becomes its own paragraph. */
export function textToHtml(text: string): string {
	return text
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter(Boolean)
		.map((line) => `<p>${escapeHtml(line)}</p>`)
		.join('');
}

/** A web or email address as it should be saved: a bare address gets https://, an email gets mailto:. */
export function normalizeLink(input: string): string | null {
	const address = input.trim();
	if (!address) return null;
	if (/^(https?:\/\/|mailto:)/i.test(address)) return address;
	if (/^[^\s@/]+@[^\s@]+\.[^\s@]+$/.test(address)) return `mailto:${address}`;
	if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(address)) return `https://${address}`;
	return null;
}
