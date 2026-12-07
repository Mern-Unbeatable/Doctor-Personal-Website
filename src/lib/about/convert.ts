import type { AboutRecord, Bilingual } from '../api/backend';
import type { Locale } from '../i18n/locale';
import { pick } from '../fees/convert';
import { paragraphsOf } from '../services-page/convert';
import type { WhyChooseIconId } from '../why-choose/content';
import type { AboutImage, AboutPage } from './page';

/** Pure conversions between what the backend keeps for the About page and what the sections show. */

/** The backend gives each picture's address only; a usual photo shape is used for its box (the page crops it). */
const PHOTO_WIDTH = 1200;
const PHOTO_HEIGHT = 1000;

const imageOf = (src: string | null | undefined, alt: string | null | undefined, fallbackAlt: string): AboutImage => ({ src: src ?? '', alt: alt?.trim() || fallbackAlt, width: PHOTO_WIDTH, height: PHOTO_HEIGHT });

const lines = (items: readonly Bilingual[] | undefined, locale: Locale): string[] => (items ?? []).map((item) => pick(item, locale)).filter(Boolean);

/** The About page in the visitor's language. Without a saved page every text is empty and there are no pictures. */
export function toAboutPage(record: AboutRecord | null, locale: Locale): AboutPage {
	const title = pick(record?.pageTitle, locale);
	const intro = paragraphsOf(pick(record?.introduction, locale));
	const educationHeading = pick(record?.educationHeading, locale);
	const expertiseHeading = pick(record?.expertiseHeading, locale);
	const onlineTitle = pick(record?.onlineCardTitle, locale);
	return {
		hero: { title, intro: intro[0] ?? '', introMore: intro.slice(1).join('\n\n'), image: imageOf(record?.imageUrl, record?.imageAlt, title) },
		education: { heading: educationHeading, intro: pick(record?.educationIntro, locale), items: lines(record?.qualifications, locale), image: imageOf(record?.educationImageUrl, record?.educationImageAlt, educationHeading) },
		expertise: { heading: expertiseHeading, intro: pick(record?.expertiseIntro, locale), items: lines(record?.expertiseItems, locale), image: imageOf(record?.expertiseImageUrl, record?.expertiseImageAlt, expertiseHeading) },
		whyChoose: {
			heading: pick(record?.whyHeading, locale),
			captionLine1: '',
			captionLine2: '',
			features: [...(record?.whyCards ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).map((card) => ({ icon: card.icon as WhyChooseIconId, title: pick(card.title, locale), body: pick(card.text, locale) })),
		},
		approach: { heading: pick(record?.treatmentHeading, locale), paragraphs: paragraphsOf(pick(record?.treatmentBody, locale)) },
		chambers: {
			heading: pick(record?.placesHeading, locale),
			intro: pick(record?.placesIntro, locale),
			onlineTitle,
			onlineHint: pick(record?.onlineCardLine, locale),
			onlineImage: record?.onlineImageUrl ? imageOf(record.onlineImageUrl, record.onlineImageAlt, onlineTitle) : { src: '', alt: '', width: 0, height: 0 },
		},
	};
}
