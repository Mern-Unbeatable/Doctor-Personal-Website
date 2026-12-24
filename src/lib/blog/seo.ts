import type { BlogRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import type { BlogPost } from './content';

/** Google's `BlogPosting` structured data for one post. Absolute URLs only; parts the backend leaves empty are left out. */
export function blogPostingJsonLd(input: {
	post: BlogPost;
	record: BlogRecord;
	locale: Locale;
	url: string;
	description: string;
	authorName: string;
}): Record<string, unknown> {
	const { post, record, locale, url, description, authorName } = input;
	const image = record.imageUrl?.trim();
	return {
		'@context': 'https://schema.org',
		'@type': 'BlogPosting',
		headline: post.title,
		...(description ? { description } : {}),
		...(image ? { image: [image] } : {}),
		...(record.publishedOn ? { datePublished: record.publishedOn } : {}),
		...(record.updatedAt ? { dateModified: record.updatedAt } : {}),
		inLanguage: locale,
		mainEntityOfPage: { '@type': 'WebPage', '@id': url },
		url,
		author: { '@type': 'Person', name: authorName },
		publisher: { '@type': 'Person', name: authorName },
	};
}

/** The JSON for a `<script type="application/ld+json">`, safe to put inside the page. */
export function jsonLdText(data: Record<string, unknown>): string {
	return JSON.stringify(data).replace(/</g, '\\u003c');
}
