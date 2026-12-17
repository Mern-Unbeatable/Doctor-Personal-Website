import type { Bilingual, BlogImageBlock, BlogListBlock, BlogRecord, BlogSections, BlogText } from '../api/backend';

/** The dashboard form for a blog post and its checks. The backend keeps every text in English and Bangla. */

export interface TextRow {
	headingEn: string;
	headingBn: string;
	bodyEn: string;
	bodyBn: string;
}

export interface ListRow {
	/** Shown after this text section (1 = the first). */
	after: string;
	headingEn: string;
	headingBn: string;
	leadEn: string;
	leadBn: string;
	/** One item per line (the Bangla line at the same place translates the English line). */
	itemsEn: string;
	itemsBn: string;
	closingEn: string;
	closingBn: string;
}

export interface ImageRow extends ListRow {
	side: 'Left' | 'Right';
	/** The picture the person chose; without one the saved picture (url) is kept. */
	file: File | null;
	url: string | null;
}

export interface BlogForm {
	titleLeadEn: string;
	titleLeadBn: string;
	titleRestEn: string;
	titleRestBn: string;
	/** "2027-02-10". */
	date: string;
	introEn: string;
	introBn: string;
	texts: TextRow[];
	images: ImageRow[];
	lists: ListRow[];
}

export type BlogFormErrors = Record<string, string>;

export const emptyText = (): TextRow => ({ headingEn: '', headingBn: '', bodyEn: '', bodyBn: '' });
export const emptyList = (): ListRow => ({ after: '1', headingEn: '', headingBn: '', leadEn: '', leadBn: '', itemsEn: '', itemsBn: '', closingEn: '', closingBn: '' });
export const emptyImage = (): ImageRow => ({ ...emptyList(), side: 'Right', file: null, url: null });

export const emptyBlogForm = (): BlogForm => ({ titleLeadEn: '', titleLeadBn: '', titleRestEn: '', titleRestBn: '', date: '', introEn: '', introBn: '', texts: [emptyText()], images: [], lists: [] });

const rawLines = (value: string): string[] => value.split(/\r?\n/).map((line) => line.trim());
const countOf = (text: string) => rawLines(text).filter(Boolean).length;
const joined = (items: readonly Bilingual[], key: 'en' | 'bn'): string => items.map((item) => (item[key] ?? '').trim()).join('\n');
const pair = (en: string, bn: string): Bilingual => ({ en: en.trim(), bn: bn.trim() });
const pairs = (en: string, bn: string): Bilingual[] => {
	const bangla = rawLines(bn);
	return rawLines(en).map((line, index) => ({ en: line, bn: bangla[index] ?? '' })).filter((item) => item.en !== '');
};
const line = (text: Bilingual | null | undefined, key: 'en' | 'bn') => text?.[key] ?? '';
const lead = (title: Bilingual | null | undefined, key: 'en' | 'bn') => line(title, key).split(/\r?\n/)[0] ?? '';
const rest = (title: Bilingual | null | undefined, key: 'en' | 'bn') => line(title, key).split(/\r?\n/).slice(1).join(' ');
const bySort = <T extends { sortOrder: number }>(items: readonly T[] | null | undefined): T[] => [...(items ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);

const listRow = (section: BlogRecord['listSections'][number]): ListRow => ({
	after: String(section.after ?? 1),
	headingEn: line(section.heading, 'en'), headingBn: line(section.heading, 'bn'),
	leadEn: line(section.body, 'en'), leadBn: line(section.body, 'bn'),
	itemsEn: joined(section.items ?? [], 'en'), itemsBn: joined(section.items ?? [], 'bn'),
	closingEn: line(section.closingText, 'en'), closingBn: line(section.closingText, 'bn'),
});

export function formFromBlog(record: BlogRecord): BlogForm {
	return {
		titleLeadEn: lead(record.title, 'en'), titleLeadBn: lead(record.title, 'bn'),
		titleRestEn: rest(record.title, 'en'), titleRestBn: rest(record.title, 'bn'),
		date: record.publishedOn,
		introEn: line(record.introduction, 'en'), introBn: line(record.introduction, 'bn'),
		texts: bySort(record.textSections).map((section) => ({ headingEn: line(section.heading, 'en'), headingBn: line(section.heading, 'bn'), bodyEn: line(section.body, 'en'), bodyBn: line(section.body, 'bn') })),
		images: bySort(record.imageSections).map((section) => ({ ...listRow(section), side: section.imageSide === 'LEFT' ? 'Left' : 'Right', file: null, url: section.imageUrl })),
		lists: bySort(record.listSections).map(listRow),
	};
}

/** The title as the backend keeps it: the lead, a new line, the rest. */
const titleOf = (form: BlogForm): Bilingual => ({
	en: [form.titleLeadEn.trim(), form.titleRestEn.trim()].filter(Boolean).join('\n'),
	bn: [form.titleLeadBn.trim(), form.titleRestBn.trim()].filter(Boolean).join('\n'),
});

export const textOf = (form: BlogForm): BlogText => ({ title: titleOf(form), publishedOn: form.date, introduction: pair(form.introEn, form.introBn) });

const block = (row: ListRow): BlogListBlock => ({ after: Math.max(1, Math.floor(Number(row.after)) || 1), heading: pair(row.headingEn, row.headingBn), body: pair(row.leadEn, row.leadBn), items: pairs(row.itemsEn, row.itemsBn), closingText: pair(row.closingEn, row.closingBn) });

/** The first block follows text section 1, the second follows text section 2. Extra blocks stay on the last text section, so they still show. */
export const placeAfter = (index: number, textCount: number) => Math.min(index + 1, Math.max(1, textCount));

/** The saved place, never past the last text section, so a block still shows. */
export const keptAfter = (after: string, textCount: number) => Math.min(Math.max(1, Math.floor(Number(after)) || 1), Math.max(1, textCount));

const blankText = (row: TextRow) => !row.headingEn.trim() && !row.bodyEn.trim() && !row.headingBn.trim() && !row.bodyBn.trim();

/** Empty text sections at the end. The first section is never counted: a new one is added under the images already there. */
const openTexts = (texts: readonly TextRow[]) => {
	let count = 0;
	for (let index = texts.length - 1; index >= 1; index -= 1) {
		if (!blankText(texts[index]!)) break;
		count += 1;
	}
	return count;
};

/** Keep each image and list on the text it already follows, so a new empty text section appears under them. */
export function settleOpenText(form: BlogForm) {
	const open = openTexts(form.texts);
	if (open === 0) return;
	const count = Math.max(1, form.texts.length - open);
	const fix = (row: ListRow, index: number) => {
		const next = String(placeAfter(index, count));
		if (row.after !== next) row.after = next;
	};
	form.images.forEach(fix);
	form.lists.forEach(fix);
}

export const sectionsOf = (form: BlogForm): BlogSections => ({
	textSections: form.texts.map((row) => ({ heading: pair(row.headingEn, row.headingBn), body: pair(row.bodyEn, row.bodyBn) })),
	imageSections: form.images.map((row): BlogImageBlock => ({ ...block(row), after: keptAfter(row.after, form.texts.length), imageSide: row.side })),
	listSections: form.lists.map((row) => ({ ...block(row), after: keptAfter(row.after, form.texts.length) })),
});

/** What is wrong with the form, by field. A new post also needs its main picture and a picture for every image section. */
export function validateBlogForm(form: BlogForm, pictures: { creating: boolean; hasImage: boolean }): BlogFormErrors {
	const errors: BlogFormErrors = {};
	if (!form.titleLeadEn.trim()) errors.titleLeadEn = 'Enter the title.';
	if (!form.date) errors.date = 'Choose the date.';
	if (!form.introEn.trim()) errors.introEn = 'Write the introduction.';
	if (form.texts.length === 0) errors.texts = 'Add at least one text section.';
	form.texts.forEach((row, index) => {
		if (!row.headingEn.trim() || !row.bodyEn.trim()) errors[`text.${index}`] = 'Fill in the heading and the text (in English).';
	});
	const checkBlock = (key: string, row: ListRow, index: number) => {
		if (!row.headingEn.trim()) errors[`${key}.${index}`] = 'Enter the heading (in English).';
		else if (countOf(row.itemsBn) > countOf(row.itemsEn)) errors[`${key}.${index}`] = 'There are more Bangla list lines than English lines. Each Bangla line translates the English line at the same place.';
		else if (!(Number(row.after) >= 1)) errors[`${key}.${index}`] = 'Choose the text section it comes after (1 is the first).';
	};
	form.images.forEach((row, index) => {
		checkBlock('image', row, index);
		if (!errors[`image.${index}`] && !row.file && !row.url) errors[`image.${index}`] = 'Add the picture of this section.';
	});
	form.lists.forEach((row, index) => checkBlock('list', row, index));
	if (pictures.creating && !pictures.hasImage) errors.image = 'Add the main picture.';
	return errors;
}

/** Only the text that changed (a text sent is sent in both languages). */
export function changesFromForm(loaded: BlogRecord, form: BlogForm): Partial<BlogText> {
	const before = textOf(formFromBlog(loaded));
	const now = textOf(form);
	const changes: Record<string, unknown> = {};
	for (const key of Object.keys(now) as (keyof BlogText)[]) if (JSON.stringify(now[key]) !== JSON.stringify(before[key])) changes[key] = now[key];
	return changes as Partial<BlogText>;
}

/** True when any section, or the picture of an image section, was changed. */
export const sectionsChanged = (loaded: BlogRecord, form: BlogForm): boolean =>
	JSON.stringify(sectionsOf(form)) !== JSON.stringify(sectionsOf(formFromBlog(loaded))) || form.images.some((row) => row.file !== null);

export function blogProblemText(status: number, said: string): string {
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change the blog.';
	if (status === 404) return 'This post no longer exists. The list will be refreshed.';
	if (status === 0) return 'The server cannot be reached. Please check your connection and try again.';
	return said || 'Something went wrong. Please try again.';
}
