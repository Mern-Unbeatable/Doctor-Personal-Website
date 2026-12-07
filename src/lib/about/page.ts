import { WHY_CHOOSE_ICON_LIST, type WhyChooseIconId } from '../why-choose/content';

/**
 * The About page as the sections show it, in the visitor's language. It is kept by the backend (see ./backend.ts and ./convert.ts).
 */

export interface AboutImage {
	src: string;
	alt: string;
	width: number;
	height: number;
}

export interface AboutPage {
	hero: { title: string; intro: string; introMore: string; image: AboutImage };
	education: { heading: string; intro: string; items: string[]; image: AboutImage };
	expertise: { heading: string; intro: string; items: string[]; image: AboutImage };
	whyChoose: { heading: string; captionLine1: string; captionLine2: string; features: { icon: WhyChooseIconId; title: string; body: string }[] };
	approach: { heading: string; paragraphs: string[] };
	/** The words above the chambers. The chambers themselves (places, days, times, fees) come from the Chambers page. */
	chambers: { heading: string; intro: string; onlineTitle: string; onlineHint: string; onlineImage: AboutImage };
}

/** The icons a "Why choose me" card can have. */
export const WHY_CHOOSE_ICONS: readonly { value: WhyChooseIconId; label: string }[] = WHY_CHOOSE_ICON_LIST;

/**
 * The saved page under the names the About sections already use, so a section only changes where its text comes from.
 */
export function aboutContent(page: AboutPage) {
	return {
		ABOUT_PAGE_TITLE: page.hero.title,
		ABOUT_PAGE_INTRO: page.hero.intro,
		ABOUT_PAGE_INTRO_MORE: page.hero.introMore,
		ABOUT_PAGE_IMAGE: page.hero.image,
		EDUCATION_CREDENTIALS_HEADING: page.education.heading,
		EDUCATION_CREDENTIALS_INTRO: page.education.intro,
		EDUCATION_CREDENTIALS_ITEMS: page.education.items,
		EDUCATION_CREDENTIALS_IMAGE: page.education.image,
		ABOUT_EXPERTISE_HEADING: page.expertise.heading,
		ABOUT_EXPERTISE_INTRO: page.expertise.intro,
		ABOUT_EXPERTISE_ITEMS: page.expertise.items,
		ABOUT_EXPERTISE_IMAGE: page.expertise.image,
		WHY_CHOOSE_HEADING: page.whyChoose.heading,
		WHY_CHOOSE_CAPTION: { line1: page.whyChoose.captionLine1, line2: page.whyChoose.captionLine2 },
		WHY_CHOOSE_FEATURES: page.whyChoose.features,
		TREATMENT_APPROACH_HEADING: page.approach.heading,
		TREATMENT_APPROACH_PARAGRAPHS: page.approach.paragraphs,
		ABOUT_CHAMBERS_HEADING: page.chambers.heading,
		ABOUT_CHAMBERS_INTRO: page.chambers.intro,
		ABOUT_CHAMBERS_ONLINE: {
			title: page.chambers.onlineTitle,
			hint: page.chambers.onlineHint,
			image: page.chambers.onlineImage,
		},
	};
}
