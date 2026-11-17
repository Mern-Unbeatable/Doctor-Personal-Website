import { EDUCATION_CREDENTIALS_HEADING, EDUCATION_CREDENTIALS_IMAGE, EDUCATION_CREDENTIALS_INTRO, EDUCATION_CREDENTIALS_ITEMS } from '../education-credentials/content';
import { TREATMENT_APPROACH_HEADING, TREATMENT_APPROACH_PARAGRAPHS } from '../treatment-approach/content';
import { WHY_CHOOSE_CAPTION, WHY_CHOOSE_FEATURES, WHY_CHOOSE_HEADING, type WhyChooseIconId } from '../why-choose/content';
import { ABOUT_EXPERTISE_HEADING, ABOUT_EXPERTISE_IMAGE, ABOUT_EXPERTISE_INTRO, ABOUT_EXPERTISE_ITEMS, ABOUT_PAGE_IMAGE, ABOUT_PAGE_INTRO, ABOUT_PAGE_INTRO_MORE, ABOUT_PAGE_TITLE } from './content';

/**
 * The About page as the doctor edits it in the dashboard: one saved document, one group of fields per section.
 * Until the first save the page is the text and pictures it was written with, so nothing on the site changes.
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
	/** Bangla text for the fields above (written in the dashboard). */
	bn?: unknown;
}

/** The icons a "Why choose me" card can have. */
export const WHY_CHOOSE_ICONS: readonly { value: WhyChooseIconId; label: string }[] = [
	{ value: 'hand-heart', label: 'Hand and heart' },
	{ value: 'shield-user', label: 'Shield' },
	{ value: 'navigation-2', label: 'Arrow' },
	{ value: 'handshake', label: 'Handshake' },
];

const copyImage = (image: AboutImage): AboutImage => ({ src: image.src, alt: image.alt, width: image.width, height: image.height });

export const ABOUT_PAGE_SEED: AboutPage = {
	hero: { title: ABOUT_PAGE_TITLE, intro: ABOUT_PAGE_INTRO, introMore: ABOUT_PAGE_INTRO_MORE, image: copyImage(ABOUT_PAGE_IMAGE) },
	education: { heading: EDUCATION_CREDENTIALS_HEADING, intro: EDUCATION_CREDENTIALS_INTRO, items: [...EDUCATION_CREDENTIALS_ITEMS], image: copyImage(EDUCATION_CREDENTIALS_IMAGE) },
	expertise: { heading: ABOUT_EXPERTISE_HEADING, intro: ABOUT_EXPERTISE_INTRO, items: [...ABOUT_EXPERTISE_ITEMS], image: copyImage(ABOUT_EXPERTISE_IMAGE) },
	whyChoose: {
		heading: WHY_CHOOSE_HEADING,
		captionLine1: WHY_CHOOSE_CAPTION.line1,
		captionLine2: WHY_CHOOSE_CAPTION.line2,
		features: WHY_CHOOSE_FEATURES.map(({ icon, title, body }) => ({ icon, title, body })),
	},
	approach: { heading: TREATMENT_APPROACH_HEADING, paragraphs: [...TREATMENT_APPROACH_PARAGRAPHS] },
	chambers: {
		heading: 'Where I See Patients',
		intro: 'Dr. Thomas sees patients in person at the chambers below, and by video from anywhere. Choose the place and the time that suit you, then book your appointment.',
		onlineTitle: 'Online video consultation',
		onlineHint: 'From home, by video call',
		onlineImage: { src: '', alt: '', width: 0, height: 0 },
	},
};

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
		ABOUT_CHAMBERS_HEADING: (page.chambers ?? ABOUT_PAGE_SEED.chambers).heading,
		ABOUT_CHAMBERS_INTRO: (page.chambers ?? ABOUT_PAGE_SEED.chambers).intro,
		ABOUT_CHAMBERS_ONLINE: {
			title: page.chambers?.onlineTitle || ABOUT_PAGE_SEED.chambers.onlineTitle,
			hint: page.chambers?.onlineHint ?? ABOUT_PAGE_SEED.chambers.onlineHint,
			image: page.chambers?.onlineImage ?? ABOUT_PAGE_SEED.chambers.onlineImage,
		},
	};
}
