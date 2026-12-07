import type { Bilingual, ExpertiseListItem, ExpertiseRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import { pick } from '../fees/convert';
import { paragraphsToHtml } from '../blog/convert';
import type { ExpertiseCard } from './content';

/** Pure conversions between what the backend keeps for an area of expertise and what the pages show. */

/** The backend gives each picture's address only; a usual photo shape is used for its box (the page crops it). */
const PHOTO_WIDTH = 880;
const PHOTO_HEIGHT = 910;
const SECTION_WIDTH = 1280;
const SECTION_HEIGHT = 720;

const lines = (items: readonly Bilingual[], locale: Locale): string[] => items.map((item) => pick(item, locale)).filter(Boolean);
const bySort = <T extends { sortOrder: number }>(items: readonly T[]): T[] => [...items].sort((a, b) => a.sortOrder - b.sortOrder);

/** An area for the cards (the home page and the Areas of Expertise page): its title, address and picture. */
export type ExpertiseSummary = Pick<ExpertiseCard, 'id' | 'slug' | 'title' | 'href' | 'image'>;

export function toExpertiseSummary(item: ExpertiseListItem, locale: Locale): ExpertiseSummary {
	const title = pick(item.title, locale);
	return {
		id: item.id,
		slug: item.slug,
		title,
		href: `${locale === 'bn' ? '/bn' : ''}/areas-of-expertise/${item.slug}`,
		image: { src: item.imageUrl ?? '', alt: item.imageAlt?.trim() || title, width: PHOTO_WIDTH, height: PHOTO_HEIGHT },
	};
}

/** A whole area for its page: the text sections first, then the image sections (picture on alternate sides), then the closing note. */
export function toExpertiseCard(record: ExpertiseRecord, locale: Locale): ExpertiseCard {
	const sections = bySort(record.sections);
	const heading = pick(record.closingHeading, locale);
	const body = pick(record.closingText, locale);
	return {
		...toExpertiseSummary(record, locale),
		intro: paragraphsToHtml(pick(record.introduction, locale)),
		sections: sections.flatMap((section) => (section.kind === 'TEXT' ? [{ heading: pick(section.heading, locale), body: paragraphsToHtml(pick(section.body, locale)) }] : [])),
		splits: sections
			.flatMap((section) => (section.kind === 'IMAGE_LIST' ? [section] : []))
			.map((section, index) => ({
				heading: pick(section.heading, locale),
				lead: pick(section.body, locale),
				items: lines(section.items, locale),
				closing: '',
				imageSide: index % 2 === 0 ? 'right' : 'left',
				image: { src: section.imageUrl ?? '', alt: pick(section.heading, locale), width: SECTION_WIDTH, height: SECTION_HEIGHT },
			})),
		...(heading || body ? { note: { heading, body: paragraphsToHtml(body) } } : {}),
	};
}

/** True when the area has Bangla text in its body (not just the title): else the Bangla page shows English with a notice. */
export const hasBanglaBody = (record: ExpertiseRecord): boolean =>
	[record.introduction, ...(record.closingHeading ? [record.closingHeading] : []), ...(record.closingText ? [record.closingText] : []), ...record.sections.flatMap((section) => [section.heading, section.body, ...(section.kind === 'IMAGE_LIST' ? section.items : [])])].some((text) => text.bn.trim() !== '');
