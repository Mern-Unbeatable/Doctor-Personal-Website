import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, test } from 'vitest';
import {
	FOOTER_COLUMNS,
	FOOTER_CONNECT,
	FOOTER_COPYRIGHT_SUFFIX,
	FOOTER_EMAIL,
	FOOTER_LAYOUT,
	FOOTER_PROFILE,
	FOOTER_SOCIALS,
} from '../../lib/footer/content';
import Footer from './Footer.astro';

let html = '';

beforeAll(async () => {
	const container = await AstroContainer.create();
	html = (await container.renderToString(Footer)).replaceAll('&#39;', "'").replaceAll('&amp;', '&');
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

describe('Footer: content and links', () => {
	test('renders the connect strip, profile, link columns and copyright', () => {
		expect(html).toContain(FOOTER_CONNECT.line1);
		expect(html).toContain(FOOTER_CONNECT.line2);
		expect(html).toContain(FOOTER_PROFILE.name);
		expect(html).toContain(FOOTER_PROFILE.role);
		expect(html).toContain(`placeholder="${FOOTER_EMAIL.placeholder}"`);
		expect(html).toContain('aria-label="Site"');
		expect(html).toContain(FOOTER_COPYRIGHT_SUFFIX);
		expect(html).toContain('2026');
	});

	test('every column and link from content is present', () => {
		for (const column of FOOTER_COLUMNS) {
			expect(html).toContain(column.title);
			for (const link of column.links) {
				expect(html).toContain(link.label);
				expect(html).toContain(`href="${link.href}"`);
			}
		}
	});
});

describe('Footer: connect strip', () => {
	test('heading uses a typographic apostrophe, mint colour and semibold weight', () => {
		expect(FOOTER_CONNECT.line1).toBe('Let’s Connect');
		const heading = openingTag(html, `id="${FOOTER_LAYOUT.headingId}"`);
		expect(heading).toContain('text-surface');
		expect(heading).toContain('font-semibold');
		expect(heading).not.toContain('font-bold');
	});

	test('heartbeat is a thick pale pulse that keeps its stroke width when stretched', () => {
		const svg = openingTag(html, 'data-footer-pulse');
		expect(svg).toContain('right-0');
		const pulse = html.slice(html.indexOf('data-footer-pulse'));
		const markup = pulse.slice(0, pulse.indexOf('</svg>'));
		expect(markup).toContain('stroke-width="12"');
		expect(markup).toContain('vector-effect="non-scaling-stroke"');
	});

	test('email field is an underlined row with a thin arrow submit', () => {
		const form = openingTag(html, 'data-footer-email');
		expect(form).toContain('border-b');
		expect(html).toContain('aria-label="Submit email"');
		const afterForm = html.slice(html.indexOf('data-footer-email'));
		expect(afterForm.slice(0, afterForm.indexOf('</form>'))).toContain('stroke-width="1.5"');
	});
});

describe('Footer: email placeholder', () => {
	test('the placeholder is a soft, faded hint rather than solid white text', () => {
		const input = openingTag(html, 'id="footer-email"');
		expect(input).toContain('placeholder:text-white/60');
		expect(input).not.toContain('placeholder:text-white/85');
	});

	test('what the visitor types stays fully white', () => {
		expect(openingTag(html, 'id="footer-email"')).toContain(' text-white ');
	});
});

describe('Footer: light panel', () => {
	test('panel is a mint inset card, 12px from the shell edge', () => {
		const panel = openingTag(html, 'data-footer-panel');
		expect(panel).toContain('bg-surface');
		expect(panel).toContain('mx-3');
	});

	test('avatar sits on a slate rounded square and is smaller than before', () => {
		const avatar = openingTag(html, 'data-footer-avatar');
		expect(avatar).toContain('bg-feature');
		expect(avatar).toContain('laptop:size-16');
		expect(avatar).toContain('src="/assets/footerImage.webp"');
	});

	test('name is semibold, not heavy bold', () => {
		const name = openingTag(html, 'data-footer-name');
		expect(name).toContain('font-semibold');
		expect(name).not.toContain('font-bold');
	});

	test('socials are outlined buttons with the brand glyph drawn directly', () => {
		for (const social of FOOTER_SOCIALS) {
			const start = html.indexOf(`aria-label="${social.label}"`);
			expect(start, social.label).toBeGreaterThan(-1);
			const link = html.slice(html.lastIndexOf('<a', start), html.indexOf('</a>', start));
			expect(link).toContain('border-brand-soft');
			// The brand glyph itself, drawn large in dark ink: no black tile behind it.
			expect(link).not.toContain('<rect');
			expect(link).toContain('data-social-glyph');
			expect(link).toMatch(/<svg[^>]*size-6/);
			expect(link).toMatch(/<svg[^>]*fill="currentColor"/);
		}
	});

	test('column headings are regular weight and links are muted', () => {
		for (const tag of html.match(/<h3[^>]*data-footer-column-title[^>]*>/g) ?? []) {
			expect(tag).toContain('font-normal');
			expect(tag).not.toContain('font-bold');
		}
		expect(html.match(/data-footer-column-title/g)).toHaveLength(FOOTER_COLUMNS.length);
	});

	test('copyright line is centred at body size', () => {
		const copy = openingTag(html, 'data-footer-copyright');
		expect(copy).toContain('text-center');
		expect(copy).toContain('text-base');
	});
});

describe('Footer: backdrop', () => {
	test('has a striped mist backdrop behind the shell', () => {
		const backdrop = openingTag(html, 'data-footer-backdrop');
		expect(backdrop).toContain('aria-hidden="true"');
		expect(html).toContain('bg-hero-stripes');
	});

	test('stripes fade in from nothing at the top, so the top edge is plain light mist', () => {
		const stripes = openingTag(html, 'data-footer-stripes');
		// The mask starts fully transparent at the top and only reaches full strength lower down.
		expect(stripes).toMatch(/mask-\[linear-gradient\(to_bottom,transparent(_0%)?,/);
		expect(stripes).not.toMatch(/\bopacity-(40|50|60|70|80|90|100)\b/);
	});

	test('the base gradient starts from the plain page colour', () => {
		expect(html).toContain('from-surface');
		expect(html).toContain('via-surface');
	});
});
