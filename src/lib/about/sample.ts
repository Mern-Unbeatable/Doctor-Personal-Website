import { EDUCATION_CREDENTIALS_HEADING, EDUCATION_CREDENTIALS_IMAGE, EDUCATION_CREDENTIALS_INTRO, EDUCATION_CREDENTIALS_ITEMS } from '../education-credentials/content';
import { TREATMENT_APPROACH_HEADING, TREATMENT_APPROACH_PARAGRAPHS } from '../treatment-approach/content';
import { WHY_CHOOSE_CAPTION, WHY_CHOOSE_FEATURES, WHY_CHOOSE_HEADING } from '../why-choose/content';
import { ABOUT_PAGE_BN } from '../i18n/bn/about-page';
import type { AboutRecord, Bilingual } from '../api/backend';
import { ABOUT_EXPERTISE_HEADING, ABOUT_EXPERTISE_IMAGE, ABOUT_EXPERTISE_INTRO, ABOUT_EXPERTISE_ITEMS, ABOUT_PAGE_IMAGE, ABOUT_PAGE_INTRO, ABOUT_PAGE_INTRO_MORE, ABOUT_PAGE_TITLE } from './content';
import type { AboutImage, AboutPage } from './page';

/** Test-only: the About page the website used to ship with (the website ships with none now; it comes from the backend). */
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

/** The same page as the backend answers (English, and the Bangla it used to have), so tests can serve it. */
const bn = ABOUT_PAGE_BN;
const pair = (en: string, bangla: string | undefined): Bilingual => ({ en, bn: bangla ?? '' });
const pairs = (en: readonly string[], bangla: readonly string[] | undefined): Bilingual[] => en.map((line, index) => pair(line, bangla?.[index]));
const seed = ABOUT_PAGE_SEED;
export const SAMPLE_ABOUT_RECORD: AboutRecord = {
	id: 'about-1',
	doctorId: 'doctor-1',
	pageTitle: pair(seed.hero.title, bn.hero?.title),
	introduction: pair([seed.hero.intro, seed.hero.introMore].filter(Boolean).join('\n\n'), [bn.hero?.intro, bn.hero?.introMore].filter(Boolean).join('\n\n')),
	imageUrl: seed.hero.image.src,
	imageAlt: seed.hero.image.alt,
	educationHeading: pair(seed.education.heading, bn.education?.heading),
	educationIntro: pair(seed.education.intro, bn.education?.intro),
	qualifications: pairs(seed.education.items, bn.education?.items),
	educationImageUrl: seed.education.image.src,
	educationImageAlt: seed.education.image.alt,
	expertiseHeading: pair(seed.expertise.heading, bn.expertise?.heading),
	expertiseIntro: pair(seed.expertise.intro, bn.expertise?.intro),
	expertiseItems: pairs(seed.expertise.items, bn.expertise?.items),
	expertiseImageUrl: seed.expertise.image.src,
	expertiseImageAlt: seed.expertise.image.alt,
	whyHeading: pair(seed.whyChoose.heading, bn.whyChoose?.heading),
	whyCards: seed.whyChoose.features.map((feature, index) => ({ id: `card-${index}`, icon: feature.icon, title: pair(feature.title, bn.whyChoose?.features?.[index]?.title), text: pair(feature.body, bn.whyChoose?.features?.[index]?.body), sortOrder: index })),
	treatmentHeading: pair(seed.approach.heading, bn.approach?.heading),
	treatmentBody: pair(seed.approach.paragraphs.join('\n\n'), (bn.approach?.paragraphs ?? []).join('\n\n')),
	placesHeading: pair(seed.chambers.heading, bn.chambers?.heading),
	placesIntro: pair(seed.chambers.intro, bn.chambers?.intro),
	onlineCardTitle: pair(seed.chambers.onlineTitle, bn.chambers?.onlineTitle),
	onlineCardLine: pair(seed.chambers.onlineHint, bn.chambers?.onlineHint),
	onlineImageUrl: null,
	onlineImageAlt: null,
	hasBangla: true,
	createdAt: '2026-12-07T00:00:00.000Z',
	updatedAt: '2026-12-07T00:00:00.000Z',
};
