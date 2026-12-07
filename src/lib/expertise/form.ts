import type { Bilingual, ExpertiseBlock, ExpertiseChanges, ExpertiseRecord, ExpertiseText } from '../api/backend';

/** The dashboard form for an area of expertise and its checks. The backend keeps every text in English and Bangla. */

export interface TextRow {
	headingEn: string;
	headingBn: string;
	bodyEn: string;
	bodyBn: string;
}

export interface ImageRow {
	headingEn: string;
	headingBn: string;
	leadEn: string;
	leadBn: string;
	/** One item per line (the Bangla line at the same place translates the English line). */
	itemsEn: string;
	itemsBn: string;
	/** The picture the person chose; without one the saved picture (url) is kept. */
	file: File | null;
	url: string | null;
}

export interface ExpertiseForm {
	titleEn: string;
	titleBn: string;
	introEn: string;
	introBn: string;
	texts: TextRow[];
	images: ImageRow[];
	closingHeadingEn: string;
	closingHeadingBn: string;
	closingTextEn: string;
	closingTextBn: string;
}

export type ExpertiseFormErrors = Record<string, string>;

export const emptyText = (): TextRow => ({ headingEn: '', headingBn: '', bodyEn: '', bodyBn: '' });
export const emptyImage = (): ImageRow => ({ headingEn: '', headingBn: '', leadEn: '', leadBn: '', itemsEn: '', itemsBn: '', file: null, url: null });
export const emptyExpertiseForm = (): ExpertiseForm => ({ titleEn: '', titleBn: '', introEn: '', introBn: '', texts: [emptyText()], images: [], closingHeadingEn: '', closingHeadingBn: '', closingTextEn: '', closingTextBn: '' });

const rawLines = (value: string): string[] => value.split(/\r?\n/).map((line) => line.trim());
const countOf = (text: string) => rawLines(text).filter(Boolean).length;
const joined = (items: readonly Bilingual[], key: 'en' | 'bn'): string => items.map((item) => (item[key] ?? '').trim()).join('\n');
const pair = (en: string, bn: string): Bilingual => ({ en: en.trim(), bn: bn.trim() });
const pairs = (en: string, bn: string): Bilingual[] => {
	const bangla = rawLines(bn);
	return rawLines(en).map((line, index) => ({ en: line, bn: bangla[index] ?? '' })).filter((item) => item.en !== '');
};
const bySort = <T extends { sortOrder: number }>(items: readonly T[]): T[] => [...items].sort((a, b) => a.sortOrder - b.sortOrder);

export function formFromExpertise(record: ExpertiseRecord): ExpertiseForm {
	const sections = bySort(record.sections);
	return {
		titleEn: record.title.en, titleBn: record.title.bn,
		introEn: record.introduction.en, introBn: record.introduction.bn,
		texts: sections.flatMap((section) => (section.kind === 'TEXT' ? [{ headingEn: section.heading.en, headingBn: section.heading.bn, bodyEn: section.body.en, bodyBn: section.body.bn }] : [])),
		images: sections.flatMap((section) =>
			section.kind === 'IMAGE_LIST'
				? [{ headingEn: section.heading.en, headingBn: section.heading.bn, leadEn: section.body.en, leadBn: section.body.bn, itemsEn: joined(section.items, 'en'), itemsBn: joined(section.items, 'bn'), file: null, url: section.imageUrl }]
				: [],
		),
		closingHeadingEn: record.closingHeading?.en ?? '', closingHeadingBn: record.closingHeading?.bn ?? '',
		closingTextEn: record.closingText?.en ?? '', closingTextBn: record.closingText?.bn ?? '',
	};
}

/** The text of the area. The closing note is sent only when it has something in it. */
export function textOf(form: ExpertiseForm): ExpertiseText {
	const note = form.closingHeadingEn.trim() || form.closingTextEn.trim() || form.closingHeadingBn.trim() || form.closingTextBn.trim();
	return {
		title: pair(form.titleEn, form.titleBn),
		introduction: pair(form.introEn, form.introBn),
		...(note ? { closingHeading: pair(form.closingHeadingEn, form.closingHeadingBn), closingText: pair(form.closingTextEn, form.closingTextBn) } : {}),
	};
}

/** The sections in the order the page shows them: the text sections, then the image sections. */
export const sectionsOf = (form: ExpertiseForm): ExpertiseBlock[] => [
	...form.texts.map((row): ExpertiseBlock => ({ kind: 'TEXT', heading: pair(row.headingEn, row.headingBn), body: pair(row.bodyEn, row.bodyBn) })),
	...form.images.map((row): ExpertiseBlock => ({ kind: 'IMAGE_LIST', heading: pair(row.headingEn, row.headingBn), body: pair(row.leadEn, row.leadBn), items: pairs(row.itemsEn, row.itemsBn) })),
];

/** What is wrong with the form, by field. A new area also needs its main picture and a picture for every image section. */
export function validateExpertiseForm(form: ExpertiseForm, pictures: { creating: boolean; hasImage: boolean }): ExpertiseFormErrors {
	const errors: ExpertiseFormErrors = {};
	if (!form.titleEn.trim()) errors.titleEn = 'Enter the title.';
	if (!form.introEn.trim()) errors.introEn = 'Write the introduction.';
	if (form.texts.length === 0) errors.texts = 'Add at least one text section.';
	form.texts.forEach((row, index) => {
		if (!row.headingEn.trim() || !row.bodyEn.trim()) errors[`text.${index}`] = 'Fill in the heading and the text (in English).';
	});
	form.images.forEach((row, index) => {
		if (!row.headingEn.trim()) errors[`image.${index}`] = 'Enter the heading (in English).';
		else if (countOf(row.itemsBn) > countOf(row.itemsEn)) errors[`image.${index}`] = 'There are more Bangla list lines than English lines. Each Bangla line translates the English line at the same place.';
		else if (!row.file && !row.url) errors[`image.${index}`] = 'Add the picture of this section.';
	});
	if ((form.closingHeadingEn.trim() === '') !== (form.closingTextEn.trim() === '') && (form.closingHeadingEn.trim() || form.closingTextEn.trim())) errors.closing = 'Fill in both the heading and the text of the closing note, or leave both empty.';
	if (pictures.creating && !pictures.hasImage) errors.image = 'Add the main picture.';
	return errors;
}

/** Only the text that changed (a text sent is sent in both languages). */
export function changesFromForm(loaded: ExpertiseRecord, form: ExpertiseForm): ExpertiseChanges {
	const now = textOf(form);
	const before = textOf(formFromExpertise(loaded));
	const changes: Record<string, unknown> = {};
	for (const key of Object.keys(now) as (keyof ExpertiseText)[]) if (JSON.stringify(now[key]) !== JSON.stringify(before[key])) changes[key] = now[key];
	return changes as ExpertiseChanges;
}

/** True when any section, or the picture of an image section, was changed. */
export const sectionsChanged = (loaded: ExpertiseRecord, form: ExpertiseForm): boolean =>
	JSON.stringify(sectionsOf(form)) !== JSON.stringify(sectionsOf(formFromExpertise(loaded))) || form.images.some((row) => row.file !== null);

export function expertiseProblemText(status: number, said: string): string {
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change the areas of expertise.';
	if (status === 404) return 'This area no longer exists. The list will be refreshed.';
	if (status === 0) return 'The server cannot be reached. Please check your connection and try again.';
	return said || 'Something went wrong. Please try again.';
}
