import { getLocale, type Locale } from './locale';

/** Short interface texts that are not part of any content module (labels for screen readers, page titles, form messages). */

type PageText = { title: string; description: string };

export interface Ui {
	siteName: string;
	skipToContent: string;
	backToTop: string;
	nav: { primary: string; mobile: string; openMenu: string; closeMenu: string; language: string };
	footerLabel: string;
	submitEmail: string;
	labels: { blogArticles: string; contactDetails: string; socialLinks: string; serviceOfferings: string };
	carousel: {
		services: string;
		previousServices: string;
		nextServices: string;
		reviews: string;
		previousReview: string;
		nextReview: string;
	};
	back: { blog: string; services: string; caseStudies: string; expertise: string };
	/** Shown on a Bangla page whose long text has not been translated yet. */
	notTranslated: string;
	validation: { name: string; email: string; emailInvalid: string; service: string };
	pages: {
		home: PageText;
		about: PageText;
		blog: PageText;
		services: PageText;
		caseStudy: PageText;
		expertise: PageText;
		faq: PageText;
		contact: PageText;
		book: PageText;
		privacy: PageText;
		terms: PageText;
		notFound: PageText;
	};
}

export const UI_EN: Ui = {
	siteName: 'Dr. Thomas',
	skipToContent: 'Skip to content',
	backToTop: 'Back to top',
	nav: { primary: 'Primary', mobile: 'Mobile', openMenu: 'Open menu', closeMenu: 'Close menu', language: 'Language' },
	footerLabel: 'Site',
	submitEmail: 'Submit email',
	labels: {
		blogArticles: 'Blog articles',
		contactDetails: 'Contact details',
		socialLinks: 'Social links',
		serviceOfferings: 'Service offerings',
	},
	carousel: {
		services: 'Services carousel',
		previousServices: 'Previous services',
		nextServices: 'Next services',
		reviews: 'Patient reviews carousel',
		previousReview: 'Previous review',
		nextReview: 'Next review',
	},
	back: { blog: 'Back to Blog', services: 'Back to Services', caseStudies: 'Back to Case Study', expertise: 'Back to Areas of Expertise' },
	notTranslated: 'The Bangla version of this page is coming soon. The text below is shown in English.',
	validation: {
		name: 'Please enter your name.',
		email: 'Please enter your email.',
		emailInvalid: 'Please enter a valid email address.',
		service: 'Please choose a service.',
	},
	pages: {
		home: {
			title: 'Dr. Thomas | Medicine Specialist',
			description: 'Meet Dr. Thomas, MBBS, FCPS (Medicine). Personalized internal medicine, chronic care, and preventive health.',
		},
		about: {
			title: 'About | Dr. Thomas',
			description: 'Meet Dr. Thomas - Internal Medicine specialist focused on personalized, evidence-based care.',
		},
		blog: {
			title: 'Blog | Dr. Thomas',
			description: 'Health articles and insights from Dr. Thomas - diabetes, blood pressure, chronic care, and prevention.',
		},
		services: {
			title: 'Services | Dr. Thomas',
			description: 'Personalized medical services from Dr. Thomas - consultations, chronic care, prevention, and wellness guidance.',
		},
		caseStudy: {
			title: 'Case Study | Dr. Thomas',
			description: 'Case studies from Dr. Thomas on diabetes care, chronic conditions, and preventive wellness.',
		},
		expertise: {
			title: 'Areas of Expertise | Dr. Thomas',
			description: 'Areas of expertise from Dr. Thomas - hypertension, heart and thyroid, respiratory, diabetes, preventive screenings, and gastrointestinal care.',
		},
		faq: {
			title: 'FAQ | Dr. Thomas',
			description: 'Answers to common questions about booking, visits, services, and care with Dr. Thomas.',
		},
		contact: {
			title: 'Contact Me | Dr. Thomas',
			description: 'Reach Dr. Thomas by phone, email, or visit - California-based Internal Medicine care.',
		},
		book: {
			title: 'Schedule a check-up | Dr. Thomas',
			description: 'Book an appointment with Dr. Thomas - clinic hours, location, and contact form.',
		},
		privacy: {
			title: 'Privacy Policy | Dr. Thomas',
			description: 'How Dr. Thomas collects, uses, and protects personal information on this website.',
		},
		terms: {
			title: 'Terms & Conditions | Dr. Thomas',
			description: 'Terms & Conditions for using Dr. Thomas’s website, booking appointments, and submitting forms.',
		},
		notFound: {
			title: 'Page not found | Dr. Thomas',
			description: 'This page is missing. Head back to the Dr. Thomas homepage.',
		},
	},
};

export const UI_BN: Ui = {
	siteName: 'ডা. টমাস',
	skipToContent: 'মূল বিষয়বস্তুতে যান',
	backToTop: 'উপরে ফিরে যান',
	nav: { primary: 'প্রধান মেনু', mobile: 'মোবাইল মেনু', openMenu: 'মেনু খুলুন', closeMenu: 'মেনু বন্ধ করুন', language: 'ভাষা' },
	footerLabel: 'সাইট',
	submitEmail: 'ইমেইল জমা দিন',
	labels: {
		blogArticles: 'ব্লগ নিবন্ধ',
		contactDetails: 'যোগাযোগের তথ্য',
		socialLinks: 'সামাজিক যোগাযোগমাধ্যম',
		serviceOfferings: 'সেবাসমূহ',
	},
	carousel: {
		services: 'সেবার ক্যারোসেল',
		previousServices: 'আগের সেবা',
		nextServices: 'পরের সেবা',
		reviews: 'রোগীদের মতামতের ক্যারোসেল',
		previousReview: 'আগের মতামত',
		nextReview: 'পরের মতামত',
	},
	back: { blog: 'ব্লগে ফিরে যান', services: 'সেবায় ফিরে যান', caseStudies: 'কেস স্টাডিতে ফিরে যান', expertise: 'বিশেষজ্ঞতার ক্ষেত্রে ফিরে যান' },
	notTranslated: 'এই পাতার বাংলা সংস্করণ শিগগিরই আসছে। নিচের লেখা আপাতত ইংরেজিতে দেখানো হচ্ছে।',
	validation: {
		name: 'অনুগ্রহ করে আপনার নাম লিখুন।',
		email: 'অনুগ্রহ করে আপনার ইমেইল লিখুন।',
		emailInvalid: 'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা লিখুন।',
		service: 'অনুগ্রহ করে একটি সেবা বেছে নিন।',
	},
	pages: {
		home: {
			title: 'ডা. টমাস | মেডিসিন বিশেষজ্ঞ',
			description: 'ডা. টমাসের সঙ্গে পরিচিত হোন। এমবিবিএস, এফসিপিএস (মেডিসিন), ব্যক্তিগত ইন্টারনাল মেডিসিন, দীর্ঘমেয়াদি রোগের সেবা ও প্রতিরোধমূলক স্বাস্থ্যসেবা।',
		},
		about: {
			title: 'পরিচিতি | ডা. টমাস',
			description: 'ডা. টমাসের সঙ্গে পরিচিত হোন। তিনি ইন্টারনাল মেডিসিন বিশেষজ্ঞ, যিনি ব্যক্তিগত ও প্রমাণভিত্তিক সেবায় মনোযোগী।',
		},
		blog: {
			title: 'ব্লগ | ডা. টমাস',
			description: 'ডা. টমাসের স্বাস্থ্যবিষয়ক নিবন্ধ: ডায়াবেটিস, রক্তচাপ, দীর্ঘমেয়াদি রোগের সেবা ও প্রতিরোধ।',
		},
		services: {
			title: 'সেবাসমূহ | ডা. টমাস',
			description: 'ডা. টমাসের ব্যক্তিগত চিকিৎসাসেবা: পরামর্শ, দীর্ঘমেয়াদি রোগের সেবা, প্রতিরোধ ও সুস্থ জীবনযাপনের দিকনির্দেশনা।',
		},
		caseStudy: {
			title: 'কেস স্টাডি | ডা. টমাস',
			description: 'ডায়াবেটিস, দীর্ঘমেয়াদি রোগ ও প্রতিরোধমূলক সুস্থতা নিয়ে ডা. টমাসের কেস স্টাডি।',
		},
		expertise: {
			title: 'বিশেষজ্ঞতার ক্ষেত্র | ডা. টমাস',
			description: 'ডা. টমাসের বিশেষজ্ঞতার ক্ষেত্র: উচ্চ রক্তচাপ, হৃদরোগ ও থাইরয়েড, শ্বাসতন্ত্র, ডায়াবেটিস, প্রতিরোধমূলক স্ক্রিনিং এবং পরিপাকতন্ত্রের সেবা।',
		},
		faq: {
			title: 'সচরাচর জিজ্ঞাসা | ডা. টমাস',
			description: 'অ্যাপয়েন্টমেন্ট, ভিজিট, সেবা ও চিকিৎসা নিয়ে সাধারণ প্রশ্নের উত্তর।',
		},
		contact: {
			title: 'যোগাযোগ | ডা. টমাস',
			description: 'ফোন বা ইমেইলে ডা. টমাসের সঙ্গে যোগাযোগ করুন। ক্যালিফোর্নিয়াভিত্তিক ইন্টারনাল মেডিসিন সেবা।',
		},
		book: {
			title: 'স্বাস্থ্য পরীক্ষার সময় নিন | ডা. টমাস',
			description: 'ডা. টমাসের অ্যাপয়েন্টমেন্ট নিন। ক্লিনিকের সময়সূচি, ঠিকানা ও যোগাযোগ ফর্ম।',
		},
		privacy: {
			title: 'গোপনীয়তা নীতি | ডা. টমাস',
			description: 'এই ওয়েবসাইটে ডা. টমাস কীভাবে ব্যক্তিগত তথ্য সংগ্রহ, ব্যবহার ও সুরক্ষা করেন।',
		},
		terms: {
			title: 'শর্তাবলি | ডা. টমাস',
			description: 'ডা. টমাসের ওয়েবসাইট ব্যবহার, অ্যাপয়েন্টমেন্ট নেওয়া ও ফর্ম জমা দেওয়ার শর্তাবলি।',
		},
		notFound: {
			title: 'পাতাটি পাওয়া যায়নি | ডা. টমাস',
			description: 'পাতাটি পাওয়া যাচ্ছে না। ডা. টমাসের হোমপেজে ফিরে যান।',
		},
	},
};

const DICTIONARIES: Record<Locale, Ui> = { en: UI_EN, bn: UI_BN };

export const uiFor = (locale: Locale): Ui => DICTIONARIES[locale];

/** The interface texts for the current request. */
export const getUi = (astro: { locals?: { locale?: unknown } }): Ui => uiFor(getLocale(astro));
