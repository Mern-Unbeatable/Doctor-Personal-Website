import sanitizeHtml from 'sanitize-html';
import { isRichHtml, isRichEmpty, type RichVariant } from './text';

/**
 * The only markup a rich text field may keep. Everything else is removed on the server when it is saved (and again
 * when a page is drawn), so a pasted script, an inline style or an onclick never reaches a visitor. Fonts, colours and
 * sizes come from the website's own styles, never from the editor.
 */

const MINI_TAGS = ['p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'a'];
const FULL_TAGS = [...MINI_TAGS, 'u', 's', 'h2', 'h3', 'blockquote', 'img'];

/** Alignment is kept as one of these classes (the site's own), never as a style. */
export const ALIGN_CLASSES = ['text-center', 'text-right', 'text-justify'] as const;

const SAFE_LINK = /^(https?:\/\/|mailto:)/i;
const SAFE_IMAGE = (src: string) => (/^\/assets\/[\w./-]+$/.test(src) && !src.includes('..')) || /^https:\/\/[^\s"'<>]+$/i.test(src);

function options(variant: RichVariant): sanitizeHtml.IOptions {
	const full = variant === 'full';
	return {
		allowedTags: full ? FULL_TAGS : MINI_TAGS,
		allowedAttributes: {
			a: ['href', 'rel'],
			...(full ? { img: ['src', 'alt', 'width', 'height'], p: ['class'], h2: ['class'], h3: ['class'] } : {}),
		},
		allowedClasses: full ? { p: [...ALIGN_CLASSES], h2: [...ALIGN_CLASSES], h3: [...ALIGN_CLASSES] } : {},
		allowedSchemes: ['http', 'https', 'mailto'],
		allowedSchemesAppliedToAttributes: ['href', 'src'],
		allowProtocolRelative: false,
		allowedStyles: {},
		disallowedTagsMode: 'discard',
		transformTags: {
			b: 'strong',
			i: 'em',
			strike: 's',
			del: 's',
			// The small editor has no headings: one that arrives anyway becomes a paragraph, so the text stays in blocks.
			...Object.fromEntries(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((tag) => [tag, full ? (tag === 'h1' ? 'h2' : tag === 'h2' || tag === 'h3' ? tag : 'h3') : 'p'])),
			a: (tagName, attribs) => {
				const href = (attribs.href ?? '').trim();
				// Only web and email links stay; any other address (javascript:, a bare path) leaves just the words.
				return SAFE_LINK.test(href) ? { tagName, attribs: { href, rel: 'noopener' } } : { tagName: 'span', attribs: {} as sanitizeHtml.Attributes };
			},
		},
		exclusiveFilter: (frame) => frame.tag === 'img' && !SAFE_IMAGE((frame.attribs.src ?? '').trim()),
	};
}

/** Clean editor HTML. Plain text (an old record) is returned as it is: it is always shown as text, never as markup. */
export function sanitizeRich(value: string, variant: RichVariant): string {
	if (!isRichHtml(value)) return value.trim();
	const clean = sanitizeHtml(value, options(variant)).trim();
	return isRichEmpty(clean) ? '' : clean;
}
