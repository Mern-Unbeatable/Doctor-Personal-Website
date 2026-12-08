import { PATHS, withQuery } from '../api/paths';
import { backendEnabled, callBackend } from '../auth/backend-server';
import type { BlogListItem, BlogRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import type { BlogPost } from './content';
import { toBlogPost, toBlogSummary, type BlogSummary } from './convert';

export { hasBanglaBody } from './convert';

/**
 * Server-only. The blog comes from the separate backend (GET /api/blog without a token), read on the server so the page arrives
 * with it in it. The list gives the title, date and picture; a post's sections come with that one post.
 */

const PAGE_SIZE = 50;
const MAX_PAGES = 10;

const isItem = (value: unknown): value is BlogListItem => {
	const item = value as Partial<BlogListItem> | null;
	return typeof item?.id === 'string' && typeof item.slug === 'string' && typeof item.title === 'object' && item.title !== null;
};

/** Every post, newest first as the backend gives them. Empty when the backend cannot be reached. */
export async function fetchBlogItems(): Promise<BlogListItem[]> {
	if (!backendEnabled()) return [];
	const items: BlogListItem[] = [];
	for (let page = 1; page <= MAX_PAGES; page += 1) {
		const answer = await callBackend(withQuery(PATHS.backend.blog, { page, limit: PAGE_SIZE }));
		if (answer.status !== 200 || !Array.isArray(answer.data.items)) break;
		items.push(...answer.data.items.filter(isItem));
		const total = typeof answer.data.total === 'number' ? answer.data.total : 0;
		if (page * PAGE_SIZE >= total) break;
	}
	return items;
}

/** One post with its sections (by slug or id), or null when there is none. */
export async function fetchBlogRecord(slug: string): Promise<BlogRecord | null> {
	if (!backendEnabled() || !slug) return null;
	const answer = await callBackend(PATHS.backend.blogPost(slug));
	return answer.status === 200 && isItem(answer.data) && Array.isArray((answer.data as Partial<BlogRecord>).textSections) ? (answer.data as unknown as BlogRecord) : null;
}

/** The cards of the Blog page and the home page. */
export async function getBlogPosts(locale: Locale = 'en'): Promise<BlogSummary[]> {
	return (await fetchBlogItems()).map((item) => toBlogSummary(item, locale));
}

export async function getBlogPostBySlug(slug: string, locale: Locale = 'en'): Promise<{ post: BlogPost; record: BlogRecord } | null> {
	const record = await fetchBlogRecord(slug);
	return record ? { post: toBlogPost(record, locale), record } : null;
}
