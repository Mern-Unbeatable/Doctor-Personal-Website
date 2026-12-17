import { describe, expect, test } from 'vitest';
import { hasBanglaBody, paragraphsToHtml, splitTitle, toBlogPost, toBlogSummary } from './convert';
import { changesFromForm, emptyBlogForm, emptyImage, emptyText, formFromBlog, placeAfter, sectionsChanged, sectionsOf, settleOpenText, textOf, validateBlogForm } from './form';
import { SAMPLE_BLOG_RECORDS } from './sample';

const record = () => structuredClone(SAMPLE_BLOG_RECORDS[0]!);

describe('a blog post as the pages show it', () => {
	test('the title has two lines: the bold lead and the rest', () => {
		expect(splitTitle('Heart health\nA lighter line')).toEqual({ lead: 'Heart health', rest: 'A lighter line' });
		expect(splitTitle('Only one line')).toEqual({ lead: 'Only one line', rest: '' });
		const summary = toBlogSummary({ ...record(), title: { en: 'Heart health\nA lighter line', bn: '' } }, 'en');
		expect(summary).toMatchObject({ titleLead: 'Heart health', titleRest: 'A lighter line', title: 'Heart health A lighter line', meta: 'January 27, 2025' });
		expect(summary.href).toBe('/blog/understanding-diabetes-early-signs-and-prevention');
		expect(toBlogSummary(record(), 'bn').href.startsWith('/bn/blog/')).toBe(true);
	});

	test('the sections keep their order, and "after" counts from 1', () => {
		const post = toBlogPost(record(), 'en');
		expect(post.sections.map((section) => section.heading)).toEqual(['What Is Diabetes?', 'Why Early Detection Matters', 'When to See a Doctor']);
		expect(post.splitSections?.[0]).toMatchObject({ heading: 'Common Early Signs of Diabetes', afterSectionIndex: 0, imageSide: 'right' });
		expect(post.splitSections?.[1]).toMatchObject({ afterSectionIndex: 1, imageSide: 'left' });
		expect(post.splitSections?.[0]?.items).toHaveLength(6);
		expect(post.listSections?.[0]?.afterSectionIndex).toBe(1);
	});

	test('plain paragraphs become paragraphs on the page', () => {
		expect(paragraphsToHtml('One.')).toBe('One.');
		expect(paragraphsToHtml('One.\n\nTwo & <three>.')).toBe('<p>One.</p><p>Two &amp; &lt;three&gt;.</p>');
	});

	test('the Bangla page falls back to English where there is no Bangla', () => {
		const service = record();
		service.title = { en: 'Lead\nRest', bn: 'প্রথম\nদ্বিতীয়' };
		service.introduction = { en: 'Intro', bn: 'ভূমিকা' };
		expect(toBlogPost(service, 'bn')).toMatchObject({ titleLead: 'প্রথম', titleRest: 'দ্বিতীয়', intro: 'ভূমিকা' });
		expect(toBlogPost(service, 'bn').sections[0]!.heading).toBe('What Is Diabetes?');
		expect(hasBanglaBody(service)).toBe(true);
		expect(hasBanglaBody(record())).toBe(false);
	});
});

describe('the blog form', () => {
	test('a list section with no closing line still fills the form', () => {
		const post = record();
		post.listSections[0]!.closingText = null;
		const form = formFromBlog(post);
		expect(form.titleLeadEn).toBe(post.title.en.split('\n')[0]);
		expect(form.lists[0]!.closingEn).toBe('');
		expect(form.date).toBe(post.publishedOn);
	});

	test('the saved post fills the form, and an unchanged form changes nothing', () => {
		const post = record();
		const form = formFromBlog(post);
		expect(form.titleLeadEn).toBe(post.title.en.split('\n')[0]);
		expect(form.date).toBe('2025-01-27');
		expect(form.images[0]!.url).toBe(post.imageSections[0]!.imageUrl);
		expect(changesFromForm(post, form)).toEqual({});
		expect(sectionsChanged(post, form)).toBe(false);
	});

	test('a text change sends only the text; a section change is a section change', () => {
		const post = record();
		const form = formFromBlog(post);
		form.introEn = 'A new introduction.';
		expect(changesFromForm(post, form)).toEqual({ introduction: { en: 'A new introduction.', bn: post.introduction.bn } });
		expect(sectionsChanged(post, form)).toBe(false);
		form.texts[0]!.headingEn = 'Changed';
		expect(sectionsChanged(post, form)).toBe(true);
		const withPicture = formFromBlog(post);
		withPicture.images[0]!.file = new File(['x'], 'x.webp');
		expect(sectionsChanged(post, withPicture)).toBe(true);
	});

	test('the title is the two lines together, the sections go to the backend in its shapes', () => {
		const form = { ...emptyBlogForm(), titleLeadEn: ' Heart health ', titleRestEn: 'A lighter line', titleLeadBn: 'হৃদ্‌স্বাস্থ্য', date: '2027-02-10' };
		form.images = [{ ...emptyImage(), headingEn: 'What to watch', itemsEn: 'One\nTwo', itemsBn: 'এক', after: '9', side: 'Left' }];
		expect(textOf(form).title).toEqual({ en: 'Heart health\nA lighter line', bn: 'হৃদ্‌স্বাস্থ্য' });
		expect(sectionsOf(form).imageSections[0]).toMatchObject({ after: 1, imageSide: 'Left', items: [{ en: 'One', bn: 'এক' }, { en: 'Two', bn: '' }] });
		form.texts[0] = { ...emptyText(), headingEn: 'First', bodyEn: 'Done' };
		form.texts.push({ ...emptyText(), headingEn: 'Second', bodyEn: 'Done' });
		form.images.push({ ...emptyImage(), after: '2' }, { ...emptyImage(), after: '2' });
		form.texts.push(emptyText());
		settleOpenText(form);
		expect(form.images.map((row) => row.after)).toEqual(['1', '2', '2']);
		expect(placeAfter(2, form.texts.length)).toBe(3);
	});

	test('a new post needs its texts, the main picture and a picture for every image section', () => {
		const empty = validateBlogForm(emptyBlogForm(), { creating: true, hasImage: false });
		expect(Object.keys(empty).sort()).toEqual(['date', 'image', 'introEn', 'text.0', 'titleLeadEn']);
		const form = formFromBlog(record());
		form.images[0]!.url = null;
		expect(validateBlogForm(form, { creating: false, hasImage: false })).toHaveProperty(['image.0']);
		form.images[0]!.file = new File(['x'], 'x.webp');
		expect(validateBlogForm(form, { creating: false, hasImage: false })).toEqual({});
	});

	test('more Bangla list lines than English lines are refused, and "after" must be 1 or more', () => {
		const form = formFromBlog(record());
		form.lists[0]!.itemsBn = 'এক\nদুই\nতিন\nচার\nপাঁচ\nছয়\nসাত\nআট\nনয়\nদশ';
		expect(validateBlogForm(form, { creating: false, hasImage: false })).toHaveProperty(['list.0']);
		const other = formFromBlog(record());
		other.lists[0]!.after = '0';
		expect(validateBlogForm(other, { creating: false, hasImage: false })).toHaveProperty(['list.0']);
	});
});
