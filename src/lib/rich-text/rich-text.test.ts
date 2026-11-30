import { describe, expect, test } from 'vitest';
import { sanitizeRich } from './sanitize';
import { isRichEmpty, isRichHtml, normalizeLink, plainText, textToHtml } from './text';
import { cleanValue, mergeHeld, type Field } from '../dashboard/schema';

describe('telling editor HTML from old plain text', () => {
	test('editor HTML starts with one of its block tags', () => {
		expect(isRichHtml('<p>Hello</p>')).toBe(true);
		expect(isRichHtml('<ul><li><p>a</p></li></ul>')).toBe(true);
		expect(isRichHtml('Hello <b>there</b>')).toBe(false);
		expect(isRichHtml('Blood pressure < 120 is good')).toBe(false);
	});
	test('old plain text opens in the editor as one paragraph per line, escaped', () => {
		expect(textToHtml('First line\nSecond <line>')).toBe('<p>First line</p><p>Second &lt;line&gt;</p>');
	});
});

describe('cleaning on the server', () => {
	test('scripts, styles and event handlers are removed', () => {
		const dirty = '<p style="color:red" onclick="alert(1)">Hi <script>alert(1)</script><strong>there</strong></p><img src=x onerror=alert(1)>';
		expect(sanitizeRich(dirty, 'full')).toBe('<p>Hi <strong>there</strong></p>');
	});
	test('only web and email links stay, with rel="noopener"', () => {
		expect(sanitizeRich('<p><a href="https://example.com" target="_blank">site</a></p>', 'mini')).toBe('<p><a href="https://example.com" rel="noopener">site</a></p>');
		expect(sanitizeRich('<p><a href="mailto:a@b.com">mail</a></p>', 'mini')).toBe('<p><a href="mailto:a@b.com" rel="noopener">mail</a></p>');
		expect(sanitizeRich('<p><a href="javascript:alert(1)">bad</a></p>', 'mini')).toBe('<p>bad</p>');
		expect(sanitizeRich('<p><a href="/contact">path</a></p>', 'mini')).toBe('<p>path</p>');
	});
	test('the small editor keeps bold, italic, lists and links only', () => {
		expect(sanitizeRich('<h2>Title</h2><p><u>u</u> <em>e</em></p><blockquote><p>q</p></blockquote>', 'mini')).toBe('<p>Title</p><p>u <em>e</em></p><p>q</p>');
		expect(sanitizeRich('<ol><li><p>one</p></li></ol>', 'mini')).toBe('<ol><li><p>one</p></li></ol>');
	});
	test('the full editor keeps headings, quotes, alignment classes and uploaded pictures', () => {
		const html = '<h2 class="text-center">T</h2><blockquote><p>q</p></blockquote><p class="text-right big">r</p><img src="/assets/uploads/a.webp" alt="A" width="10" height="5"><img src="data:image/png;base64,AAAA" alt="no">';
		expect(sanitizeRich(html, 'full')).toBe('<h2 class="text-center">T</h2><blockquote><p>q</p></blockquote><p class="text-right">r</p><img src="/assets/uploads/a.webp" alt="A" width="10" height="5" />');
	});
	test('old plain text is kept as plain text', () => {
		expect(sanitizeRich('  Just words, with <angle> brackets.  ', 'mini')).toBe('Just words, with <angle> brackets.');
	});
	test('empty editor HTML is saved as empty', () => {
		expect(sanitizeRich('<p></p>', 'mini')).toBe('');
		expect(sanitizeRich('<p> <br></p><p></p>', 'full')).toBe('');
	});
});

describe('plain text for lists, descriptions and excerpts', () => {
	test('tags are removed and entities read', () => {
		expect(plainText('<p>Fever &amp; cough</p><ul><li><p>rest</p></li><li><p>water</p></li></ul>')).toBe('Fever & cough rest water');
		expect(plainText('Old text')).toBe('Old text');
		expect(plainText('<p>জ্বর ও কাশি</p>')).toBe('জ্বর ও কাশি');
	});
	test('empty HTML counts as empty, a picture alone does not', () => {
		expect(isRichEmpty('<p></p>')).toBe(true);
		expect(isRichEmpty('<p><br></p>')).toBe(true);
		expect(isRichEmpty('<img src="/assets/a.webp" alt="a">')).toBe(false);
		expect(isRichEmpty('')).toBe(true);
	});
	test('a typed address becomes a link the server keeps', () => {
		expect(normalizeLink('example.com/page')).toBe('https://example.com/page');
		expect(normalizeLink('doctor@example.com')).toBe('mailto:doctor@example.com');
		expect(normalizeLink('javascript:alert(1)')).toBe(null);
	});
});

describe('the form schema with editor fields', () => {
	const fields: Field[] = [
		{ key: 'answer', label: 'Answer', type: 'textarea', required: true, rich: 'mini' },
		{ key: 'paragraphs', label: 'Paragraphs', type: 'paragraphs', required: true, rich: 'mini' },
	];
	test('"required" treats <p></p> as empty', () => {
		const { errors } = cleanValue(fields, { answer: '<p></p>', paragraphs: '<p></p>\n\n<p> </p>' }, '', sanitizeRich);
		expect(errors).toEqual({ answer: 'Answer is required.', paragraphs: 'Paragraphs is required.' });
	});
	test('values are cleaned, and each paragraph stays its own entry', () => {
		const { value, errors } = cleanValue(
			fields,
			{
				answer: '<p onclick="x()">Yes, <strong>online</strong> too.</p>',
				paragraphs: '<p>One</p>\n\n<ul><li><p>Two</p></li></ul>\n\nOld plain paragraph',
			},
			'',
			sanitizeRich,
		);
		expect(errors).toEqual({});
		expect(value).toEqual({ answer: '<p>Yes, <strong>online</strong> too.</p>', paragraphs: ['<p>One</p>', '<ul><li><p>Two</p></li></ul>', 'Old plain paragraph'] });
	});
	test('without a sanitizer a rich text form is never saved', () => {
		expect(() => cleanValue(fields, { answer: '<p>x</p>', paragraphs: 'y' })).toThrow('needs a sanitizer');
	});
});

describe('one editor for two saved fields (First + Second paragraph)', () => {
	const fields: Field[] = [{ key: 'intro', label: 'Introduction', type: 'textarea', required: true, rich: 'mini', alsoHolds: 'introMore' }];
	const save = (input: unknown) => cleanValue(fields, input, '', sanitizeRich);

	test('the form shows both saved fields in the one editor, a blank line apart', () => {
		expect(mergeHeld(fields, { intro: 'First.', introMore: 'Second.' })).toEqual({ intro: 'First.\n\nSecond.' });
		expect(mergeHeld(fields, { intro: 'Only one.', introMore: '' })).toMatchObject({ intro: 'Only one.' });
	});
	test('saving puts the first paragraph in the first field and the rest in the second', () => {
		expect(save({ intro: '<p><strong>Dr.</strong> One</p>\n\n<p>Two</p>' }).value).toEqual({ intro: '<p><strong>Dr.</strong> One</p>', introMore: '<p>Two</p>' });
		expect(save({ intro: '<p>One</p>\n\n<p>Two</p>\n\n<ul><li><p>Three</p></li></ul>' }).value).toEqual({ intro: '<p>One</p>', introMore: '<p>Two</p><ul><li><p>Three</p></li></ul>' });
		expect(save({ intro: '<p>Only one</p>' }).value).toEqual({ intro: '<p>Only one</p>', introMore: '' });
	});
	test('old plain text that was not touched is saved exactly as before', () => {
		const merged = mergeHeld(fields, { intro: 'First plain.', introMore: 'Second plain.' });
		expect(save(merged).value).toEqual({ intro: 'First plain.', introMore: 'Second plain.' });
		// a record sent the old way, both fields apart, is read the same way
		expect(save({ intro: 'First plain.', introMore: 'Second plain.' }).value).toEqual({ intro: 'First plain.', introMore: 'Second plain.' });
	});
	test('an empty editor is still "required"', () => {
		expect(save({ intro: '<p></p>' }).errors).toEqual({ intro: 'Introduction is required.' });
	});
});

describe('one plain box for a headline or sentence in two lines', () => {
	const fields: Field[] = [{ key: 'titleLead', label: 'Title', type: 'textarea', required: true, alsoHolds: 'titleRest' }];
	const save = (input: unknown) => cleanValue(fields, input, '', sanitizeRich);

	test('the form shows both parts, one per line', () => {
		expect(mergeHeld(fields, { titleLead: 'Understanding Diabetes:', titleRest: 'Early Signs' })).toEqual({ titleLead: 'Understanding Diabetes:\nEarly Signs' });
	});
	test('line 1 is saved as the bold part, the rest as the light part', () => {
		expect(save({ titleLead: 'Understanding Diabetes:\nEarly Signs' }).value).toEqual({ titleLead: 'Understanding Diabetes:', titleRest: 'Early Signs' });
		expect(save({ titleLead: 'One phrase only' }).value).toEqual({ titleLead: 'One phrase only', titleRest: '' });
		expect(save({ titleLead: 'Old way', titleRest: 'still works' }).value).toEqual({ titleLead: 'Old way', titleRest: 'still works' });
	});
	test('an empty box is still "required"', () => {
		expect(save({ titleLead: '\n' }).errors).toEqual({ titleLead: 'Title is required.' });
	});
});
