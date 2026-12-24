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
	FOOTER_PROFILE: {
		name: 'ডা. আলিফ',
		role: 'মেডিসিন বিশেষজ্ঞ',
		image: { alt: 'সাদা অ্যাপ্রন ও স্টেথোস্কোপ পরা ডা. আলিফের প্রতিকৃতি' },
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
	FOOTER_COPYRIGHT_SUFFIX: 'ডা. আলিফ। সর্বস্বত্ব সংরক্ষিত।',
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
		phonePlaceholder: 'ফোন নম্বর',
		countryLabel: 'দেশের কোড',
		datePlaceholder: 'তারিখ বেছে নিন',
		timePlaceholder: 'সময় বেছে নিন',
		timeWaiting: 'আগে চেম্বার ও তারিখ বেছে নিন',
		timeEmpty: 'এই দিনে ফাঁকা সময় নেই।',
		timeRequired: 'একটি সময় বেছে নিন।',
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
	BOOK_APPOINTMENT_FORM_HEADING: 'অ্যাপয়েন্টমেন্ট বুক করুন',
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
	FEES_CHAMBER_LABEL: 'চেম্বার বেছে নিন',
	FEES_NO_CHAMBERS: 'চেম্বারের তথ্য শিগগিরই এখানে দেওয়া হবে।',
};

export const reviewsBn: Loose<typeof Reviews> = {
	REVIEWS_HEADING: { line1: 'আমার রোগীদের', line2: 'মতামত' },
};

export const faqBn: Loose<typeof Faq> = {
	FAQ_HEADING: 'কোনো প্রশ্ন আছে?',
	FAQ_PAGE_TITLE: 'প্রশ্ন আছে? আমরা সাহায্য করতে প্রস্তুত',
	FAQ_CTA: { label: 'আরও দেখুন' },
	FAQ_EMPTY: 'এই মুহূর্তে প্রশ্নগুলো দেখানো যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন।',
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
export const privacyBn: Loose<typeof Privacy> = {
	PRIVACY_PAGE_TITLE: 'গোপনীয়তা নীতি',
	PRIVACY_INTRO:
		'আপনার গোপনীয়তা আমাদের কাছে গুরুত্বপূর্ণ। আপনি আমাদের ওয়েবসাইট বা সেবা ব্যবহার করলে আপনার ব্যক্তিগত তথ্য আমরা কীভাবে সংগ্রহ, ব্যবহার, সুরক্ষা ও পরিচালনা করি, এই গোপনীয়তা নীতিতে তা ব্যাখ্যা করা হয়েছে।',
	PRIVACY_RELATED: {
		before: 'ওয়েবসাইট ব্যবহার আমাদের',
		link: 'শর্তাবলি',
		after: 'দ্বারাও নিয়ন্ত্রিত। এই সাইটে প্রবেশ ও ব্যবহারের নিয়ম জানতে অনুগ্রহ করে ওই পাতাটি দেখুন।',
	},
	PRIVACY_SECTIONS: [
		{
			heading: 'আমরা যেসব তথ্য সংগ্রহ করি',
			items: [
				{ title: 'ব্যক্তিগত তথ্য', body: 'নাম, ইমেইল ঠিকানা, ফোন নম্বর এবং অন্যান্য যোগাযোগের তথ্য' },
				{ title: 'চিকিৎসা-সংক্রান্ত তথ্য', body: 'পরামর্শ বা অ্যাপয়েন্টমেন্টে জানানো প্রাথমিক স্বাস্থ্যতথ্য' },
				{ title: 'প্রযুক্তিগত তথ্য', body: 'আইপি ঠিকানা, ব্রাউজারের ধরন, ডিভাইসের তথ্য এবং ব্যবহারের উপাত্ত' },
			],
		},
		{
			heading: 'আপনার তথ্য আমরা যেভাবে ব্যবহার করি',
			items: [
				'অ্যাপয়েন্টমেন্ট ঠিক করা ও পরিচালনা করা',
				'জিজ্ঞাসা ও বার্তার উত্তর দেওয়া',
				'ওয়েবসাইটের কার্যকারিতা ও ব্যবহারের অভিজ্ঞতা উন্নত করা',
				'অভ্যন্তরীণ নথি সংরক্ষণ করা',
				'আইনি ও নিয়ন্ত্রক বিধিবিধান মেনে চলা',
			],
		},
		{
			heading: 'আপনার তথ্য আমরা যেভাবে ভাগ করি',
			items: [
				'আমরা আপনার ব্যক্তিগত তথ্য কারও কাছে বিক্রি করি না',
				'ওয়েবসাইট চালাতে সাহায্যকারী সেবাদাতার সঙ্গে, যেমন হোস্টিং ও ইমেইল',
				'অন্য স্বাস্থ্যসেবা পেশাজীবীর সঙ্গে, যখন আপনি চান বা চিকিৎসায় দরকার হয়',
				'আইন, বিধি বা বৈধ আইনি অনুরোধে প্রয়োজন হলে',
			],
		},
		{
			heading: 'আপনার গোপনীয়তার অধিকার',
			items: [
				'আপনার ব্যক্তিগত উপাত্ত দেখার অনুরোধ করা',
				'ভুল তথ্য সংশোধনের অনুরোধ করা',
				'আপনার উপাত্ত মুছে ফেলার অনুরোধ করা (আইনি প্রয়োজন সাপেক্ষে)',
				'যেখানে প্রযোজ্য, সম্মতি প্রত্যাহার করা',
			],
		},
		{
			heading: 'উপাত্ত সংরক্ষণ',
			bodies: ['এই নীতিতে বর্ণিত উদ্দেশ্যের জন্য, অথবা আইন ও পেশাগত মানদণ্ড অনুযায়ী যতক্ষণ দরকার, ততক্ষণই আমরা ব্যক্তিগত তথ্য সংরক্ষণ করি।'],
		},
		{
			heading: 'কুকি ও ব্যবহারের উপাত্ত',
			bodies: [
				'পাতাগুলো ঠিকভাবে চালু রাখতে এবং সাইটটি কীভাবে ব্যবহার হচ্ছে বুঝতে আমাদের ওয়েবসাইট কুকি ও অনুরূপ প্রযুক্তি ব্যবহার করতে পারে। আপনি ব্রাউজারের সেটিংসের মাধ্যমে কুকি নিয়ন্ত্রণ করতে পারেন।',
			],
		},
		{
			heading: 'উপাত্ত সুরক্ষা ও নিরাপত্তা',
			bodies: [
				'অননুমোদিত প্রবেশ, পরিবর্তন, প্রকাশ বা ধ্বংস থেকে আপনার ব্যক্তিগত উপাত্ত রক্ষা করতে আমরা যথাযথ প্রযুক্তিগত ও সাংগঠনিক ব্যবস্থা নিই।',
				'আপনার তথ্য রক্ষায় আমরা সর্বোচ্চ চেষ্টা করি, তবে অনলাইনে পাঠানো বা জমা রাখার কোনো পদ্ধতিই শতভাগ নিরাপদ নয়।',
			],
		},
		{
			heading: 'শিশুদের গোপনীয়তা',
			bodies: ['আমাদের ওয়েবসাইট প্রাপ্তবয়স্কদের জন্য। কোনো শিশুর অ্যাপয়েন্টমেন্টের অনুরোধ অভিভাবক বা আইনি তত্ত্বাবধায়কের করা উচিত।'],
		},
		{
			heading: 'তৃতীয় পক্ষের লিংক',
			bodies: ['আমাদের ওয়েবসাইটে তৃতীয় পক্ষের ওয়েবসাইটের লিংক থাকতে পারে। ওইসব বাইরের সাইটের গোপনীয়তা-চর্চা বা বিষয়বস্তুর জন্য আমরা দায়ী নই।'],
		},
		{
			heading: 'সংশ্লিষ্ট নীতি',
			bodies: ['ওয়েবসাইট ব্যবহার আমাদের শর্তাবলি দ্বারাও নিয়ন্ত্রিত। এই সাইটে প্রবেশ ও ব্যবহারের নিয়ম জানতে অনুগ্রহ করে ওই পাতাটি দেখুন।'],
		},
	],
};
export const termsBn: Loose<typeof Terms> = {
	TERMS_PAGE_TITLE: 'শর্তাবলি',
	TERMS_PRIVACY: {
		before: 'আপনার ব্যক্তিগত তথ্য আমাদের',
		link: 'গোপনীয়তা নীতি',
		after: 'অনুযায়ী পরিচালিত হয়। এই ওয়েবসাইট ব্যবহার করে আপনি গোপনীয়তা নীতির পাতায় বর্ণিত পদ্ধতিতে উপাত্ত সংগ্রহ ও ব্যবহারে সম্মতি দিচ্ছেন।',
	},
	TERMS_SECTIONS: [
		{
			blocks: [
				{
					body: 'ডা. আলিফের নিজস্ব ওয়েবসাইটে স্বাগতম। এই ওয়েবসাইটে প্রবেশ বা ব্যবহার করার মাধ্যমে আপনি নিচের শর্তাবলিতে সম্মত হচ্ছেন। অনুগ্রহ করে মনোযোগ দিয়ে পড়ুন।',
				},
			],
		},
		{
			heading: 'শর্তাবলি গ্রহণ',
			blocks: [
				{
					body: 'এই ওয়েবসাইট ব্যবহার করে, অ্যাপয়েন্টমেন্ট নিয়ে বা কোনো ফর্ম জমা দিয়ে আপনি স্বীকার করছেন যে এই শর্তাবলি আপনি পড়েছেন, বুঝেছেন এবং মেনে নিয়েছেন।',
				},
			],
		},
		{
			heading: 'ওয়েবসাইটের ব্যবহার',
			blocks: [
				{
					intro: 'আপনি সম্মত হচ্ছেন যে আপনি:',
					items: [
						'ওয়েবসাইটের কার্যকারিতার অপব্যবহার বা তাতে হস্তক্ষেপ করবেন না',
						'কোনো ব্যবস্থা বা উপাত্তে অননুমোদিত প্রবেশের চেষ্টা করবেন না',
						'মিথ্যা, বিভ্রান্তিকর বা ক্ষতিকর তথ্য জমা দেবেন না',
					],
				},
			],
		},
		{
			heading: 'ব্যবহারকারীর দায়িত্ব',
			blocks: [
				{
					intro: 'ব্যবহারকারীরা এসব বিষয়ে দায়ী:',
					items: [
						'সঠিক ও সম্পূর্ণ তথ্য দেওয়া',
						'আপনার যোগাযোগের তথ্য হালনাগাদ রাখা',
						'পরামর্শের সময় দেওয়া চিকিৎসা-পরামর্শ মেনে চলা',
					],
				},
			],
		},
		{
			heading: 'চিকিৎসা-সংক্রান্ত দাবিত্যাগ',
			blocks: [
				{
					body: 'এই ওয়েবসাইটের তথ্য শুধু সাধারণ দিকনির্দেশনার জন্য এবং তা সরাসরি পরামর্শের বিকল্প নয়। জরুরি চিকিৎসা-সমস্যায় আপনার নিকটতম জরুরি সেবায় যোগাযোগ করুন।',
				},
			],
		},
		{
			heading: 'অ্যাপয়েন্টমেন্ট',
			blocks: [
				{
					intro: 'অ্যাপয়েন্টমেন্ট নেওয়ার সময়:',
					items: [
						'অনুরোধ জমা দিলেও নিশ্চিত না হওয়া পর্যন্ত সময়ের নিশ্চয়তা নেই',
						'সময় বদলাতে বা বাতিল করতে চাইলে অনুগ্রহ করে আগে থেকে জানান',
						'পরামর্শের সময় ও ফি আগাম নোটিস ছাড়াই বদলাতে পারে',
					],
				},
			],
		},
		{
			heading: 'গোপনীয়তা ও উপাত্ত সুরক্ষা',
			blocks: [
				{
					body: 'আপনার ব্যক্তিগত তথ্য আমাদের গোপনীয়তা নীতি অনুযায়ী পরিচালিত হয়। এই ওয়েবসাইট ব্যবহার করে আপনি গোপনীয়তা নীতির পাতায় বর্ণিত পদ্ধতিতে উপাত্ত সংগ্রহ ও ব্যবহারে সম্মতি দিচ্ছেন।',
				},
			],
		},
		{
			heading: 'মেধাস্বত্ব',
			blocks: [
				{
					body: 'এই ওয়েবসাইটের সব লেখা, ছবি ও অন্যান্য বিষয়বস্তু ডা. আলিফের নিজস্ব অথবা অনুমতিক্রমে ব্যবহৃত। লিখিত সম্মতি ছাড়া আপনি এগুলোর অনুলিপি বা পুনর্ব্যবহার করতে পারবেন না।',
				},
			],
		},
		{
			heading: 'দায়বদ্ধতার সীমা',
			blocks: [
				{
					body: 'ওয়েবসাইট নির্ভুল ও চালু রাখতে আমরা কাজ করি, তবে এটি সব সময় ত্রুটিহীন বা নিরবচ্ছিন্ন থাকবে, এমন নিশ্চয়তা দিই না। আইন যতটুকু অনুমতি দেয়, ততটুকু পর্যন্ত ওয়েবসাইট ব্যবহারে ঘটা কোনো ক্ষতির জন্য আমরা দায়ী নই।',
				},
			],
		},
		{
			heading: 'শর্তাবলির পরিবর্তন',
			blocks: [
				{
					body: 'আমরা যেকোনো সময় এই শর্তাবলি হালনাগাদ করতে পারি। পরিবর্তনের পরও ওয়েবসাইট ব্যবহার চালিয়ে গেলে ধরে নেওয়া হবে, আপনি হালনাগাদ শর্ত মেনে নিয়েছেন।',
				},
			],
		},
		{
			heading: 'শেষ কথা',
			blocks: [
				{
					body: 'এই শর্তাবলির কোনো অংশে আপনি সম্মত না হলে অনুগ্রহ করে ওয়েবসাইট ব্যবহার বন্ধ করুন। আপনার চিকিৎসাসেবায় ডা. আলিফের ওপর আস্থা রাখার জন্য ধন্যবাদ।',
				},
			],
		},
	],
};
