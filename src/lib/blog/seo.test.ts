import { describe, expect, test } from 'vitest';
import { toBlogPost } from './convert';
import { SAMPLE_BLOG_RECORDS } from './sample';
import { blogPostingJsonLd, jsonLdText } from './seo';

const record = () => structuredClone(SAMPLE_BLOG_RECORDS[0]!);
const URL = 'https://example.com/blog/post';

describe('blogPostingJsonLd', () => {
	test('describes the post with its picture, dates and author', () => {
		const item = { ...record(), imageUrl: 'https://cdn.example.com/cover.webp', publishedOn: '2026-12-02', updatedAt: '2026-12-16T08:28:13.900Z' };
		const post = toBlogPost(item, 'en');
		const data = blogPostingJsonLd({ post, record: item, locale: 'en', url: URL, description: 'About diabetes.', authorName: 'Dr. Alif' });
		expect(data).toMatchObject({
			'@context': 'https://schema.org',
			'@type': 'BlogPosting',
			headline: post.title,
			description: 'About diabetes.',
			image: ['https://cdn.example.com/cover.webp'],
			datePublished: '2026-12-02',
			dateModified: '2026-12-16T08:28:13.900Z',
			inLanguage: 'en',
			mainEntityOfPage: { '@type': 'WebPage', '@id': URL },
			author: { '@type': 'Person', name: 'Dr. Alif' },
		});
	});

	test('leaves out the picture and description when there are none', () => {
		const item = { ...record(), imageUrl: null };
		const data = blogPostingJsonLd({ post: toBlogPost(item, 'bn'), record: item, locale: 'bn', url: URL, description: '', authorName: 'ডা. আলিফ' });
		expect(data).not.toHaveProperty('image');
		expect(data).not.toHaveProperty('description');
		expect(data.inLanguage).toBe('bn');
	});
});

describe('jsonLdText', () => {
	test('cannot close the script tag early', () => {
		expect(jsonLdText({ headline: '</script><b>' })).not.toContain('</script>');
	});
});
