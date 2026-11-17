import type { Loose } from '../localize';
import type { AboutPage } from '../../about/page';
import { aboutBn, educationBn, treatmentBn, whyChooseBn } from './home';

/**
 * The built-in Bangla of the About page, in the shape the dashboard saves it: only the text, laid over the English.
 * It is made from the Bangla the sections already had, so the Bangla page does not change.
 */
const text = (value: string | undefined): string => value ?? '';

export const ABOUT_PAGE_BN: Loose<Omit<AboutPage, 'bn'>> = {
	hero: {
		title: text(aboutBn.ABOUT_PAGE_TITLE),
		intro: text(aboutBn.ABOUT_PAGE_INTRO),
		introMore: text(aboutBn.ABOUT_PAGE_INTRO_MORE),
		image: { alt: text(aboutBn.ABOUT_PAGE_IMAGE?.alt) },
	},
	education: {
		heading: text(educationBn.EDUCATION_CREDENTIALS_HEADING),
		intro: text(educationBn.EDUCATION_CREDENTIALS_INTRO),
		items: [...(educationBn.EDUCATION_CREDENTIALS_ITEMS ?? [])],
		image: { alt: text(educationBn.EDUCATION_CREDENTIALS_IMAGE?.alt) },
	},
	expertise: {
		heading: text(aboutBn.ABOUT_EXPERTISE_HEADING),
		intro: text(aboutBn.ABOUT_EXPERTISE_INTRO),
		items: [...(aboutBn.ABOUT_EXPERTISE_ITEMS ?? [])],
		image: { alt: text(aboutBn.ABOUT_EXPERTISE_IMAGE?.alt) },
	},
	whyChoose: {
		heading: text(whyChooseBn.WHY_CHOOSE_HEADING),
		captionLine1: text(whyChooseBn.WHY_CHOOSE_CAPTION?.line1),
		captionLine2: text(whyChooseBn.WHY_CHOOSE_CAPTION?.line2),
		features: (whyChooseBn.WHY_CHOOSE_FEATURES ?? []).map((feature) => ({ title: text(feature.title), body: text(feature.body) })),
	},
	approach: {
		heading: text(treatmentBn.TREATMENT_APPROACH_HEADING),
		paragraphs: [...(treatmentBn.TREATMENT_APPROACH_PARAGRAPHS ?? [])],
	},
	chambers: {
		heading: 'আমি যেখানে রোগী দেখি',
		intro: 'ডা. টমাস নিচের চেম্বারগুলোতে সরাসরি এবং যেকোনো জায়গা থেকে ভিডিও কলে রোগী দেখেন। আপনার সুবিধামতো স্থান ও সময় বেছে নিয়ে অ্যাপয়েন্টমেন্ট নিন।',
		onlineTitle: 'অনলাইন ভিডিও পরামর্শ',
		onlineHint: 'ঘরে বসে, ভিডিও কলে',
	},
};
