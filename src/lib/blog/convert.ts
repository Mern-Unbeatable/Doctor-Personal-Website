import type { Bilingual, BlogListItem, BlogRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import { pick } from '../fees/convert';
import { paragraphsOf } from '../services-page/convert';
import type { BlogPost } from './content';

/** Pure conversions between what the backend keeps for a blog post and what the pages show. */

/** The backend gives each picture's address only; a usual photo shape is used for its box (the page crops it). */
const PHOTO_WIDTH = 1440;
const PHOTO_HEIGHT = 720;
const SECTION_WIDTH = 1280;
const SECTION_HEIGHT = 720;

const escapeHtml = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Plain paragraphs (separated by a blank line) as paragraphs of the page: one stays plain text, several become <p> blocks. */
export function paragraphsToHtml(text: string): string {
	const paragraphs = paragraphsOf(text);
	return paragraphs.length > 1 ? paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('') : (paragraphs[0] ?? '');
}

/** The title has two lines: the bold lead and the rest. A one-line title is all lead. */
export function splitTitle(title: string): { lead: string; rest: string } {
	const [lead = '', ...rest] = title.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
	return { lead, rest: rest.join(' ') };
}

const lines = (items: readonly Bilingual[], locale: Locale): string[] => items.map((item) => pick(item, locale)).filter(Boolean);
const bySort = <T extends { sortOrder: number }>(items: readonly T[]): T[] => [...items].sort((a, b) => a.sortOrder - b.sortOrder);

/** A post for the cards (the Blog page and the home page): title, date and picture. */
export type BlogSummary = Pick<BlogPost, 'id' | 'slug' | 'titleLead' | 'titleRest' | 'title' | 'href' | 'meta' | 'image'>;

export function toBlogSummary(item: BlogListItem, locale: Locale): BlogSummary {
	const { lead, rest } = splitTitle(pick(item.title, locale));
	const title = [lead, rest].filter(Boolean).join(' ');
	return {
		id: item.id,
		slug: item.slug,
		titleLead: lead,
		titleRest: rest,
		title,
		href: `${locale === 'bn' ? '/bn' : ''}/blog/${item.slug}`,
		meta: item.publishedOnText,
		image: { src: item.imageUrl ?? '', alt: item.imageAlt?.trim() || title, width: PHOTO_WIDTH, height: PHOTO_HEIGHT },
	};
}

/** A whole post for its page. */
export function toBlogPost(record: BlogRecord, locale: Locale): BlogPost {
	return {
		...toBlogSummary(record, locale),
		intro: paragraphsToHtml(pick(record.introduction, locale)),
		sections: bySort(record.textSections).map((section) => ({ heading: pick(section.heading, locale), body: paragraphsToHtml(pick(section.body, locale)) })),
		splitSections: bySort(record.imageSections).map((section) => ({
			heading: pick(section.heading, locale),
			lead: pick(section.body, locale),
			items: lines(section.items, locale),
			closing: pick(section.closingText, locale),
			image: { src: section.imageUrl ?? '', alt: pick(section.heading, locale), width: SECTION_WIDTH, height: SECTION_HEIGHT },
			afterSectionIndex: Math.max(0, section.after - 1),
			imageSide: section.imageSide === 'LEFT' ? 'left' : 'right',
		})),
		listSections: bySort(record.listSections).map((section) => ({
			heading: pick(section.heading, locale),
			lead: pick(section.body, locale),
			items: lines(section.items, locale),
			closing: pick(section.closingText, locale),
			afterSectionIndex: Math.max(0, section.after - 1),
		})),
	};
}

/** True when the post has Bangla text in its body (not just the title): else the Bangla page shows English with a notice. */
export const hasBanglaBody = (record: BlogRecord): boolean =>
	[record.introduction, ...record.textSections.flatMap((section) => [section.heading, section.body]), ...record.imageSections.flatMap((section) => [section.heading, section.body, ...section.items]), ...record.listSections.flatMap((section) => [section.heading, section.body, ...section.items])].some((text) => text.bn.trim() !== '');
