import type { Bilingual, ServiceListItem, ServiceRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import { pick } from '../fees/convert';
import type { ServiceImage, ServicesPageCard } from './content';

/** Pure conversions between what the backend keeps for a service and what the pages show. */

/** The backend gives each picture's address only; a usual photo shape is used for its box (the page crops it). */
const PHOTO_WIDTH = 1200;
const PHOTO_HEIGHT = 1000;

/** Paragraphs are separated by a blank line. */
export const paragraphsOf = (text: string): string[] => text.split(/\r?\n\s*\r?\n/).map((part) => part.trim()).filter(Boolean);

const imageOf = (src: string | null, alt: string | null, fallbackAlt: string): ServiceImage => ({ src: src ?? '', alt: alt?.trim() || fallbackAlt, width: PHOTO_WIDTH, height: PHOTO_HEIGHT });

const lines = (items: readonly Bilingual[], locale: Locale): string[] => items.map((item) => pick(item, locale)).filter(Boolean);

/** A service for the cards (the home carousel and the Services page): its name, address and picture. */
export type ServiceSummary = Pick<ServicesPageCard, 'id' | 'slug' | 'title' | 'href' | 'image'>;

export function toServiceSummary(item: ServiceListItem, locale: Locale): ServiceSummary {
	const title = pick(item.name, locale);
	return {
		id: item.id,
		slug: item.slug,
		title,
		href: `${locale === 'bn' ? '/bn' : ''}/services/${item.slug}`,
		image: imageOf(item.imageUrl, item.imageAlt, title),
	};
}

/** A whole service for its detail page. */
export function toServiceCard(record: ServiceRecord, locale: Locale): ServicesPageCard {
	const title = pick(record.name, locale);
	const approach = paragraphsOf(pick(record.consultationApproachFull, locale));
	const why = pick(record.whyHeading, locale);
	return {
		...toServiceSummary(record, locale),
		paragraphs: paragraphsOf(pick(record.introduction, locale)),
		includes: lines(record.includedItems, locale),
		audience: { items: lines(record.audienceItems, locale), image: imageOf(record.audienceImageUrl, record.audienceImageAlt, title) },
		approach: approach[0] ?? '',
		approachMore: approach.slice(1).join('\n\n'),
		whyChoose: { heading: why, items: lines(record.whyItems, locale), image: imageOf(record.whyImageUrl, record.whyImageAlt, why || title) },
	};
}

/** True when the service has Bangla text in its body (not just the name): else the Bangla page shows English with a notice. */
export const hasBanglaBody = (record: ServiceRecord): boolean =>
	[record.introduction, record.consultationApproachFull, ...record.includedItems, ...record.audienceItems, ...record.whyItems].some((text) => text.bn.trim() !== '');
