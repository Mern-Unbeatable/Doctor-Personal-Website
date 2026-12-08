import type { Bilingual, CaseStudyRecord, CaseStudySectionBody, CaseStudySectionRecord } from '../api/backend';
import { pick } from '../fees/convert';
import { localePath, type Locale } from '../i18n/locale';
import { paragraphsToHtml } from '../blog/convert';
import { CASE_STUDIES_PAGE_PATH, type CaseStudy, type CaseStudyImage, type CaseStudySection } from './content';

/** The backend gives each picture's address only. The page crops it inside a fixed box. */
const CARD_WIDTH = 240;
const CARD_HEIGHT = 210;
const PLAN_WIDTH = 1200;
const PLAN_HEIGHT = 780;

const photo = (src: string | null, alt: string): CaseStudyImage => ({
	src: src ?? '',
	alt,
	width: src ? CARD_WIDTH : 0,
	height: src ? CARD_HEIGHT : 0,
});

/** The page keeps the first paragraph apart from the rest. The backend stores them as one body, split by a blank line. */
export function splitBody(text: string): { body: string; more: string } {
	const [body = '', ...rest] = text.split(/\r?\n\r?\n/);
	return { body, more: rest.join('\n\n') };
}

export function joinBody(body: string, more: string): string {
	const first = body.trim();
	const rest = more.trim();
	return rest ? `${first}\n\n${rest}` : first;
}

const sectionText = (section: CaseStudySectionRecord, locale: Locale): CaseStudySection => {
	const parts = splitBody(pick(section.body, locale));
	return { heading: pick(section.heading, locale), body: paragraphsToHtml(parts.body), more: paragraphsToHtml(parts.more) };
};

const bySort = <T extends { sortOrder: number }>(items: readonly T[]): T[] => [...items].sort((a, b) => a.sortOrder - b.sortOrder);

/** A study for the cards. The list has no sections; the detail page reads those itself. */
export function toCaseStudyCard(item: Pick<CaseStudyRecord, 'id' | 'slug' | 'title' | 'imageUrl' | 'imageAlt'>, locale: Locale = 'en'): CaseStudy {
	const title = pick(item.title, locale);
	return {
		id: item.id,
		slug: item.slug,
		title,
		href: localePath(`${CASE_STUDIES_PAGE_PATH}/${item.slug}`, locale),
		image: photo(item.imageUrl, item.imageAlt?.trim() || title),
		sections: [],
		plan: { heading: '', lead: '', items: [], image: photo(null, '') },
		closing: [],
	};
}

/** A whole study for its page. */
export function toCaseStudy(record: CaseStudyRecord, locale: Locale = 'en'): CaseStudy {
	const card = toCaseStudyCard(record, locale);
	const planAlt = record.treatmentImageAlt?.trim() || pick(record.treatmentHeading, locale);
	return {
		...card,
		sections: bySort(record.sections).map((section) => sectionText(section, locale)),
		plan: {
			heading: pick(record.treatmentHeading, locale),
			lead: paragraphsToHtml(pick(record.treatmentLead, locale)),
			items: record.treatmentItems.map((item) => pick(item, locale)).filter(Boolean),
			image: { src: record.treatmentImageUrl ?? '', alt: planAlt, width: record.treatmentImageUrl ? PLAN_WIDTH : 0, height: record.treatmentImageUrl ? PLAN_HEIGHT : 0 },
		},
		closing: bySort(record.closingSections).map((section) => sectionText(section, locale)),
	};
}

const hasText = (text: Bilingual | null | undefined): boolean => !!text?.bn?.trim();

/** True when the Bangla covers the study's text, not only an empty title. */
export function hasBanglaBody(record: CaseStudyRecord): boolean {
	return [record.title, record.treatmentHeading, record.treatmentLead, ...record.treatmentItems, ...record.sections.flatMap((section) => [section.heading, section.body]), ...record.closingSections.flatMap((section) => [section.heading, section.body])].some(hasText);
}

/** A saved section back into the two boxes the form shows. */
export function sectionFields(section: CaseStudySectionRecord): { heading: Bilingual; body: string; more: string; bodyBn: string; moreBn: string } {
	const en = splitBody(section.body.en ?? '');
	const bn = splitBody(section.body.bn ?? '');
	return { heading: section.heading, body: en.body, more: en.more, bodyBn: bn.body, moreBn: bn.more };
}

export function sectionBody(headingEn: string, headingBn: string, bodyEn: string, moreEn: string, bodyBn: string, moreBn: string): CaseStudySectionBody {
	return { heading: { en: headingEn.trim(), bn: headingBn.trim() }, body: { en: joinBody(bodyEn, moreEn), bn: joinBody(bodyBn, moreBn) } };
}
