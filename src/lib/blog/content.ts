/** Blog listing + detail pages. Figma content. */

export const BLOG_PAGE_TITLE = 'Blog';

export const BLOG_SHOW_MORE = 'Show More';

/** How many posts the grid shows before "Show More" reveals the rest. */
export const BLOG_INITIAL_COUNT = 4;

export const BLOG_CARD_CTA = 'Read More';

export type BlogSection = {
	heading: string;
	body: string;
};

export type BlogSplitSection = {
	heading: string;
	lead: string;
	items: readonly string[];
	closing: string;
	image: {
		src: string;
		alt: string;
		width: number;
		height: number;
	};
	/** Insert after this text section index (0 = after first section). */
	afterSectionIndex: number;
	/** Image column side on desktop. */
	imageSide?: 'left' | 'right';
};

/** Full-width heading + lead + list + closing (no image). */
export type BlogListSection = {
	heading: string;
	lead: string;
	items: readonly string[];
	closing: string;
	/** Insert after this text section index (after any splits for that index). */
	afterSectionIndex: number;
};

export type BlogPost = {
	id: string;
	slug: string;
	titleLead: string;
	titleRest: string;
	/** Full title for detail page H1 */
	title: string;
	href: string;
	/** The date, for example "January 27, 2025". Posts saved earlier may still end with " | 4 min read"; it is not shown. */
	meta: string;
	image: {
		src: string;
		alt: string;
		width: number;
		height: number;
	};
	intro: string;
	sections: readonly BlogSection[];
	splitSections?: readonly BlogSplitSection[];
	listSections?: readonly BlogListSection[];
};

export const BLOG_LAYOUT = {
	heroSectionId: 'blog-hero',
	heroHeadingId: 'blog-page-heading',
	gridSectionId: 'blog-grid',
	detailSectionId: 'blog-detail',
	/** Figma blog card photo: 326 x 307 frame (width / height). */
	cardImageAspect: '326 / 307',
} as const;
