import type * as Footer from '../../footer/content';
import type * as Contact from '../../contact/content';
import type * as Book from '../../book-appointment/content';
import type * as NotFound from '../../not-found/content';
import type * as Services from '../../services/content';
import type * as Fees from '../../fees/content';
import type * as Reviews from '../../reviews/content';
import type * as Faq from '../../faq/content';
import type * as Articles from '../../articles/content';
import type * as Privacy from '../../privacy/content';
import type * as Terms from '../../terms/content';
import type * as Blog from '../../blog/content';
import type * as Cases from '../../case-studies/content';
import type * as Expertise from '../../expertise/content';
import type * as ServicesPage from '../../services-page/content';
import type { Loose } from '../localize';

/**
 * Bangla text for the footer, contact, booking and the headings of the listing pages.
 * Items that are saved records (services, fees, reviews, FAQ, posts) are translated in ./records.ts.
 */

export const footerBn: Loose<typeof Footer> = {
	FOOTER_CONNECT: { line1: 'যুক্ত থাকুন', line2: 'আমার সঙ্গে' },
	FOOTER_EMAIL: { label: 'ইমেইল', placeholder: 'আপনার ইমেইল লিখুন' },
	FOOTER_PROFILE: {
		name: 'ডা. টমাস',
		role: 'মেডিসিন বিশেষজ্ঞ',
		image: { alt: 'সাদা অ্যাপ্রন ও স্টেথোস্কোপ পরা ডা. টমাসের প্রতিকৃতি' },
	},
	FOOTER_COLUMNS: [
		{
			title: 'ঘুরে দেখুন',
			links: [{ label: 'কেস স্টাডি' }, { label: 'ব্লগ ও অন্তর্দৃষ্টি' }, { label: 'বিশেষজ্ঞতার ক্ষেত্র' }, { label: 'সচরাচর জিজ্ঞাসা' }],
		},
		{
			title: 'দ্রুত লিংক',
			links: [{ label: 'সেবা' }, { label: 'যোগাযোগ' }, { label: 'অ্যাপয়েন্টমেন্ট নিন' }, { label: 'ফি' }],
		},
		{
			title: 'আইনি তথ্য',
			links: [{ label: 'শর্তাবলি' }, { label: 'গোপনীয়তা নীতি' }],
		},
	],
	FOOTER_COPYRIGHT_SUFFIX: 'ডা. টমাস। সর্বস্বত্ব সংরক্ষিত।',
};

export const contactBn: Loose<typeof Contact> = {
	CONTACT_HEADING: 'যোগাযোগের তথ্য',
	CONTACT_SUBTITLE: 'প্রশ্ন বা মতামত আছে? আমরা আপনার একটি বার্তার অপেক্ষায়',
	CONTACT_IMAGE: { alt: 'ক্লিনিকে রোগীর সঙ্গে কাগজপত্র দেখছেন চিকিৎসক' },
	CONTACT_HOURS: { title: 'কর্মসময়' },
	CONTACT_LOCATION: { title: 'ঠিকানা' },
	CONTACT_SUPPORT: { title: 'সহায়তা', email: { label: 'ইমেইল:' }, phone: { label: 'ফোন:' } },
	CONTACT_FORM: {
		namePlaceholder: 'নাম',
		emailPlaceholder: 'ইমেইল',
		datePlaceholder: 'তারিখ বেছে নিন',
		servicePlaceholder: 'সেবা বেছে নিন',
		messagePlaceholder: 'বার্তা',
		submitLabel: 'অ্যাপয়েন্টমেন্ট নিন',
		sendingLabel: 'পাঠানো হচ্ছে...',
		savedNotice: 'ধন্যবাদ! আপনার অনুরোধ পাওয়া গেছে। অ্যাপয়েন্টমেন্ট নিশ্চিত করতে ক্লিনিক আপনার সঙ্গে যোগাযোগ করবে।',
		sentNotice: 'আপনার ইমেইল অ্যাপ খুলে অনুরোধটি পাঠানোর জন্য তৈরি দেখাবে। না খুললে সরাসরি আমাদের ইমেইল করুন।',
	},
	CONTACT_PAGE_TITLE: 'যোগাযোগ',
	CONTACT_PAGE_CARDS: [
		{ label: 'যোগাযোগ করুন, আমি আছি সাহায্যের জন্য' },
		{ label: 'নির্দ্বিধায় ইমেইল করুন' },
		{ label: 'আমাকে কোথায় খুঁজে পাবেন?', value: 'ক্যালিফোর্নিয়া, যুক্তরাষ্ট্র' },
	],
};

export const bookBn: Loose<typeof Book> = {
	BOOK_APPOINTMENT_TITLE: 'স্বাস্থ্য পরীক্ষার সময় নিন',
	BOOK_APPOINTMENT_IMAGE: { alt: 'ক্লিনিক ভিজিটে রোগীর হাতে কাগজ তুলে দিচ্ছেন চিকিৎসক' },
	BOOK_APPOINTMENT_SCHEDULE: {
		heading: 'অ্যাপয়েন্টমেন্টের সময়সূচি',
		headers: ['দিন', 'স্থান', 'সময়'],
	},
};

export const notFoundBn: Loose<typeof NotFound> = {
	NOT_FOUND_TITLE: 'ওহ! পাতাটি পাওয়া যায়নি',
	NOT_FOUND_BODY: 'এই পাতাটি নেই, তবে ভালো লেখার অভাব নেই! হোমপেজে ফিরে যান।',
	NOT_FOUND_CTA: { label: 'হোমে ফিরে যান' },
};

export const servicesBn: Loose<typeof Services> = {
	SERVICES_HEADING: { line1: 'আমার', line2: 'সেবাসমূহ' },
	SERVICES_DESCRIPTION: 'জীবনের প্রতিটি পর্যায়ে আপনার সুস্থতায় পাশে থাকতে সাজানো ব্যক্তিগত চিকিৎসাসেবা।',
};

export const feesBn: Loose<typeof Fees> = {
	FEES_HEADING: 'পরামর্শ ফি',
	FEES_SUBTITLE: 'মানসম্মত চিকিৎসাসেবার জন্য সহজ ও স্বচ্ছ ফি।',
};

export const reviewsBn: Loose<typeof Reviews> = {
	REVIEWS_HEADING: { line1: 'আমার রোগীদের', line2: 'মতামত' },
};

export const faqBn: Loose<typeof Faq> = {
	FAQ_HEADING: 'কোনো প্রশ্ন আছে?',
	FAQ_PAGE_TITLE: 'প্রশ্ন আছে? আমরা সাহায্য করতে প্রস্তুত',
	FAQ_CTA: { label: 'আরও দেখুন' },
};

export const articlesBn: Loose<typeof Articles> = {
	ARTICLES_HEADING: 'নিবন্ধ পড়ুন',
	ARTICLES_CTA: { label: 'আরও পড়ুন' },
	ARTICLES_CARD_CTA: 'আরও পড়ুন',
};

export const blogBn: Loose<typeof Blog> = {
	BLOG_PAGE_TITLE: 'ব্লগ',
	BLOG_SHOW_MORE: 'আরও দেখুন',
	BLOG_CARD_CTA: 'আরও পড়ুন',
};

export const casesBn: Loose<typeof Cases> = {
	CASE_STUDIES_HEADING: 'কেস স্টাডি',
	CASE_STUDIES_CTA: { label: 'আরও কেস স্টাডি' },
	CASE_STUDIES_CARD_CTA: 'পূর্ণ কেস স্টাডি',
	CASE_STUDIES_SHOW_MORE: 'আরও দেখুন',
};

export const expertiseBn: Loose<typeof Expertise> = {
	EXPERTISE_HEADING: 'বিশেষজ্ঞতার ক্ষেত্র',
	EXPERTISE_CTA: { label: 'আরও দেখুন' },
};

export const servicesPageBn: Loose<typeof ServicesPage> = {
	SERVICES_PAGE_TITLE: 'আমার সেবাসমূহ',
	SERVICES_PAGE_INTRO: 'জীবনের প্রতিটি পর্যায়ে আপনার সুস্থতায় পাশে থাকতে সাজানো ব্যক্তিগত চিকিৎসাসেবা।',
	SERVICES_DETAIL_INCLUDES_HEADING: 'এই সেবায় যা যা থাকছে',
	SERVICES_DETAIL_AUDIENCE_HEADING: 'এই সেবা কাদের জন্য',
	SERVICES_DETAIL_APPROACH_HEADING: 'পরামর্শের পদ্ধতি',
};

/** Only the page headings: the legal text itself stays English until a lawyer has reviewed a Bangla version. */
export const privacyBn: Loose<typeof Privacy> = { PRIVACY_PAGE_TITLE: 'গোপনীয়তা নীতি' };
export const termsBn: Loose<typeof Terms> = { TERMS_PAGE_TITLE: 'শর্তাবলি' };
