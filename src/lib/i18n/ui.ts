import { getLocale, type Locale } from './locale';

/** Short interface texts that are not part of any content module (labels for screen readers, page titles, form messages). */

type PageText = { title: string; description: string };

export interface BookingText {
	type: string;
	offline: string;
	online: string;
	chamber: string;
	chamberPlaceholder: string;
	location: string;
	date: string;
	datePlaceholder: string;
	dateWaiting: string;
	time: string;
	timeWaiting: string;
	fee: string;
	phone: string;
	errors: { chamber: string; date: string; time: string };
	/** The parts of the day the times are grouped in. */
	periods: { morning: string; afternoon: string; evening: string };
	/** The date and time window, and the button that opens it. */
	pick: { title: string; placeholder: string; confirm: string; close: string; onlineNote: string };
	/** Serial numbers: each time of the day has one, and a time goes to one patient only. */
	serial: {
		label: string;
		booked: string;
		checking: string;
		/** The day has no free time left. */
		dayFull: string;
		/** Someone else was given the time while the visitor was filling the form. */
		takenNow: string;
		/** Said when the system picked the next free serial and time by itself. */
		auto: string;
		/** After the booking is saved: {serial}, {date} and {time} are filled in. */
		saved: string;
	};
}

export interface HomeSectionsText {
	packages: { label: string; offline: string; online: string };
	payments: { alt: string; payWith: string };
	videos: { heading: string; play: string };
}

export interface LoginRoleText {
	title: string;
	hint: string;
}

/** The login page itself, including the email form and what it says when something goes wrong. */
export interface LoginPageText {
	title: string;
	intro: string;
	useEmail: string;
	usePhone: string;
	backToSite: string;
	or: string;
	emailLabel: string;
	emailPlaceholder: string;
	passwordLabel: string;
	passwordPlaceholder: string;
	show: string;
	hide: string;
	submit: string;
	/** The doctor's title under the name on the picture. */
	doctorRole: string;
	imageAlt: string;
	errorNotSetUp: string;
	errorTooMany: string;
	errorWrong: string;
}

export interface SignupText {
	title: string;
	intro: string;
	nameLabel: string;
	namePlaceholder: string;
	errorName: string;
	errorNameInvalid: string;
	/** The agreement: {terms} and {privacy} are replaced by links named by the two labels. */
	agree: { text: string; terms: string; privacy: string };
	errorTerms: string;
	submit: string;
	/** Sent to the number: the code step. */
	verify: string;
	errorExists: string;
	errorTooMany: string;
	errorFailed: string;
	/** A number that is already registered: the person is sent to the login. */
	exists: { title: string; body: string; login: string; another: string };
	/** {name} is replaced by the patient's name. */
	success: { title: string; body: string; continue: string };
	haveAccount: string;
	loginLink: string;
	/** On the login page. */
	newHere: string;
	createLink: string;
}

export interface LoginText {
	trigger: string;
	/** Shown instead of Login when someone is signed in: back to their dashboard. */
	dashboardLink: string;
	menuLabel: string;
	roles: { doctor: LoginRoleText; patient: LoginRoleText; staff: LoginRoleText };
	/** {role} is replaced by the role title. */
	pageHeading: string;
	pageIntro: string;
	chooseRole: string;
	/** The login page itself: one page for the doctor, the compounder and the patient. */
	page: LoginPageText;
	phone: {
		country: string;
		/** Country names by two-letter code (BD, IN, ...). */
		countries: Record<string, string>;
		number: string;
		placeholder: string;
		submit: string;
		errorEmpty: string;
		errorInvalid: string;
	};
	otp: {
		heading: string;
		/** {phone} is replaced by the number. */
		sent: string;
		changeNumber: string;
		/** {n} is the box number. */
		digit: string;
		verify: string;
		errorIncomplete: string;
		errorWrong: string;
		errorUnregistered: string;
		errorInactive: string;
		errorTooMany: string;
		errorNotSetUp: string;
		resend: string;
		/** {s} is the seconds left. */
		resendIn: string;
		resent: string;
		demoNote: string;
	};
	success: { title: string; body: string; continue: string };
	/** The patient sign-up page, and the way to it from the login page. */
	signup: SignupText;
	/** Shown on the compounder sign-in page: which numbers work in the demonstration. */
	dashboard: { welcome: string; signedInAs: string; signOut: string; comingSoon: string };
}

export interface Ui {
	siteName: string;
	skipToContent: string;
	backToTop: string;
	nav: { primary: string; mobile: string; openMenu: string; closeMenu: string; language: string };
	/** Login: the navbar button, the role options, the phone and code screens and the placeholder dashboards. */
	login: LoginText;
	/** Home page sections added with the offline / online packages and the video cards. */
	sections: HomeSectionsText;
	/** The booking form: consultation type, chamber, date, time and fee. */
	booking: BookingText;
	/** The cards that show where the doctor sees patients (About page). */
	chambersSection: { address: string; days: string; hours: string; fee: string; online: string; onlineHint: string; onlineTag: string; inPerson: string; how: string; choose: string; book: string; empty: string };
	footerLabel: string;
	labels: { blogArticles: string; contactDetails: string; socialLinks: string; serviceOfferings: string };
	carousel: {
		services: string;
		previousServices: string;
		nextServices: string;
		reviews: string;
		previousReview: string;
		nextReview: string;
		chambers: string;
		previousChambers: string;
		nextChambers: string;
	};
	back: { blog: string; services: string; caseStudies: string; expertise: string };
	/** Shown on a Bangla page whose long text has not been translated yet. */
	notTranslated: string;
	validation: { name: string; email: string; emailInvalid: string; phone: string; phoneInvalid: string; service: string };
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
	login: {
		trigger: 'Login',
		dashboardLink: 'Dashboard',
		menuLabel: 'Choose how you sign in',
		roles: {
			doctor: { title: 'Consultant / Doctor', hint: 'Manage the clinic and the website' },
			patient: { title: 'Patient / User', hint: 'Appointments, prescriptions and documents' },
			staff: { title: 'Compounder / Staff', hint: 'Appointments and assigned work' },
		},
		pageHeading: 'Sign in as {role}',
		pageIntro: 'Enter your mobile number. We will send you a one-time code.',
		chooseRole: 'Choose how you want to sign in',
		page: {
			title: 'Login',
			intro: 'Enter your mobile number to open your dashboard.',
			useEmail: 'Use email and password instead',
			usePhone: 'Use my phone number instead',
			backToSite: 'Back to website',
			or: 'or',
			emailLabel: 'Email',
			emailPlaceholder: 'doctor@gmail.com',
			passwordLabel: 'Password',
			passwordPlaceholder: 'Enter your password',
			show: 'Show',
			hide: 'Hide',
			submit: 'Login',
			doctorRole: 'Medicine Specialist',
			imageAlt: 'Dr. Thomas smiling in a white coat with arms crossed',
			errorNotSetUp: 'Login is not set up yet. Ask the site owner to add the doctor email and password.',
			errorTooMany: 'Too many attempts. Please wait a few minutes and try again.',
			errorWrong: 'Incorrect email or password.',
		},
		phone: {
			country: 'Country code',
			countries: { BD: 'Bangladesh', IN: 'India', PK: 'Pakistan', NP: 'Nepal', AE: 'United Arab Emirates', SA: 'Saudi Arabia', MY: 'Malaysia', SG: 'Singapore', GB: 'United Kingdom', US: 'United States / Canada' },
			number: 'Mobile number',
			placeholder: '01XXXXXXXXX',
			submit: 'Continue',
			errorEmpty: 'Please enter your mobile number.',
			errorInvalid: 'This mobile number does not look right. Please check it and try again.',
		},
		otp: {
			heading: 'Enter the code',
			sent: 'We sent a 6-digit code to {phone}.',
			changeNumber: 'Change number',
			digit: 'Digit {n}',
			verify: 'Verify',
			errorIncomplete: 'Please enter all 6 digits.',
			errorWrong: 'This code is not correct. Please try again.',
			errorUnregistered: 'This number is not registered yet. Please check it.',
			errorInactive: 'This account is switched off. Please ask the doctor to turn it on.',
			errorTooMany: 'Too many attempts. Please wait a few minutes and try again.',
			errorNotSetUp: 'Login is not set up yet. Ask the site owner to add the doctor email and password.',
			resend: 'Resend code',
			resendIn: 'Resend code in {s}s',
			resent: 'A new code has been sent.',
			demoNote: 'Demo only: no message is sent. Use the code 123456.',
		},
		success: {
			title: 'You are signed in',
			body: 'Your number has been verified.',
			continue: 'Go to dashboard',
		},
		signup: {
			title: 'Create your account',
			intro: 'Sign up as a patient to book visits, chat with the doctor and keep your records in one place.',
			nameLabel: 'Full name',
			namePlaceholder: 'Your full name',
			errorName: 'Please enter your full name.',
			errorNameInvalid: 'Please use letters only in your name.',
			agree: { text: 'I agree to the {terms} and the {privacy}.', terms: 'Terms', privacy: 'Privacy Policy' },
			errorTerms: 'Please agree to continue.',
			submit: 'Continue',
			verify: 'Create account',
			errorExists: 'This number is already registered. Please log in.',
			errorTooMany: 'Too many attempts. Please wait a few minutes and try again.',
			errorFailed: 'We could not create your account. Please try again.',
			exists: { title: 'You already have an account', body: '{phone} is already registered, so there is no need to sign up again. Please log in.', login: 'Go to login', another: 'Use another number' },
			success: { title: 'Your account is ready', body: 'Welcome, {name}. Your number has been verified.', continue: 'Go to my dashboard' },
			haveAccount: 'Already have an account?',
			loginLink: 'Log in',
			newHere: 'New patient?',
			createLink: 'Create an account',
		},
		dashboard: {
			welcome: 'Welcome',
			signedInAs: 'Signed in with {phone}',
			signOut: 'Sign out',
			comingSoon: 'This dashboard is being built. It will appear here soon.',
		},
	},
	sections: {
		packages: { label: 'Package type', offline: 'Offline', online: 'Online' },
		payments: { alt: 'Accepted payment methods: Visa, Mastercard, American Express, UnionPay, bKash, Nagad, Rocket, Upay and other banks and mobile wallets', payWith: 'Pay With' },
		videos: { heading: 'Health Videos', play: 'Play video: {title}' },
	},
	booking: {
		type: 'Consultation type',
		offline: 'Offline (at the chamber)',
		online: 'Online video',
		chamber: 'Chamber',
		chamberPlaceholder: 'Choose a chamber',
		location: 'Location',
		date: 'Appointment date',
		datePlaceholder: 'Choose a date',
		dateWaiting: 'Choose a chamber first',
		time: 'Available time',
		timeWaiting: 'Choose a date to see the times',
		fee: 'Consultation fee',
		phone: 'Phone (optional)',
		errors: { chamber: 'Please choose a chamber.', date: 'Please choose a date.', time: 'Please choose a time.' },
		periods: { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' },
		pick: { title: 'Choose date & time', placeholder: 'Choose date & time', confirm: 'Confirm', close: 'Close', onlineNote: 'Video call, from anywhere' },
		serial: {
			label: 'Serial',
			booked: 'Booked',
			checking: 'Checking the free times...',
			dayFull: 'All the serial numbers for this day are taken. Please contact the compounder or the doctor, or choose another date.',
			takenNow: 'That time was just booked by someone else. Please choose another time.',
			auto: 'We picked the next free serial and time for you (10 minutes each). You can change it.',
			saved: 'Your serial number is {serial}: {date} at {time}.',
		},
	},
	chambersSection: { address: 'Address', days: 'Days', hours: 'Hours', fee: 'Fee', online: 'Online video consultation', onlineHint: 'From home, by video call', onlineTag: 'Online', inPerson: 'In person', how: 'How', choose: 'Book here', book: 'Book an Appointment', empty: 'The chambers will be listed here soon.' },
	footerLabel: 'Site',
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
		chambers: 'Chambers carousel',
		previousChambers: 'Previous place',
		nextChambers: 'Next place',
	},
	back: { blog: 'Back to Blog', services: 'Back to Services', caseStudies: 'Back to Case Study', expertise: 'Back to Areas of Expertise' },
	notTranslated: 'The Bangla version of this page is coming soon. The text below is shown in English.',
	validation: {
		name: 'Please enter your name.',
		email: 'Please enter your email.',
		emailInvalid: 'Please enter a valid email address.',
		phone: 'Please enter your phone number.',
		phoneInvalid: 'Please enter a valid phone number.',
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
	login: {
		trigger: 'লগইন',
		dashboardLink: 'ড্যাশবোর্ড',
		menuLabel: 'কীভাবে লগইন করবেন, বেছে নিন',
		roles: {
			doctor: { title: 'পরামর্শক / ডাক্তার', hint: 'ক্লিনিক ও ওয়েবসাইট পরিচালনা করুন' },
			patient: { title: 'রোগী / ব্যবহারকারী', hint: 'অ্যাপয়েন্টমেন্ট, প্রেসক্রিপশন ও নথি' },
			staff: { title: 'কম্পাউন্ডার / কর্মী', hint: 'অ্যাপয়েন্টমেন্ট ও নির্ধারিত কাজ' },
		},
		pageHeading: '{role} হিসেবে লগইন',
		pageIntro: 'আপনার মোবাইল নম্বর দিন। আমরা একটি এককালীন কোড পাঠাব।',
		chooseRole: 'কীভাবে লগইন করতে চান, বেছে নিন',
		page: {
			title: 'লগইন',
			intro: 'আপনার ড্যাশবোর্ড খুলতে মোবাইল নম্বর দিন।',
			useEmail: 'ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন',
			usePhone: 'মোবাইল নম্বর দিয়ে লগইন করুন',
			backToSite: 'ওয়েবসাইটে ফিরুন',
			or: 'অথবা',
			emailLabel: 'ইমেইল',
			emailPlaceholder: 'যেমন doctor@gmail.com',
			passwordLabel: 'পাসওয়ার্ড',
			passwordPlaceholder: 'আপনার পাসওয়ার্ড দিন',
			show: 'দেখুন',
			hide: 'লুকান',
			submit: 'লগইন',
			doctorRole: 'মেডিসিন বিশেষজ্ঞ',
			imageAlt: 'সাদা অ্যাপ্রনে হাত গুটিয়ে হাসিমুখে দাঁড়িয়ে ডা. টমাস',
			errorNotSetUp: 'লগইন এখনো চালু করা হয়নি। সাইটের মালিককে ডাক্তারের ইমেইল ও পাসওয়ার্ড বসাতে বলুন।',
			errorTooMany: 'অনেকবার চেষ্টা করা হয়েছে। অনুগ্রহ করে কয়েক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।',
			errorWrong: 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।',
		},
		phone: {
			country: 'দেশের কোড',
			countries: { BD: 'বাংলাদেশ', IN: 'ভারত', PK: 'পাকিস্তান', NP: 'নেপাল', AE: 'সংযুক্ত আরব আমিরাত', SA: 'সৌদি আরব', MY: 'মালয়েশিয়া', SG: 'সিঙ্গাপুর', GB: 'যুক্তরাজ্য', US: 'যুক্তরাষ্ট্র / কানাডা' },
			number: 'মোবাইল নম্বর',
			placeholder: '০১৭১২৩৪৫৬৭৮',
			submit: 'চালিয়ে যান',
			errorEmpty: 'অনুগ্রহ করে আপনার মোবাইল নম্বর দিন।',
			errorInvalid: 'মোবাইল নম্বরটি সঠিক মনে হচ্ছে না। অনুগ্রহ করে দেখে আবার চেষ্টা করুন।',
		},
		otp: {
			heading: 'কোডটি দিন',
			sent: '{phone} নম্বরে ৬ সংখ্যার একটি কোড পাঠানো হয়েছে।',
			changeNumber: 'নম্বর বদলান',
			digit: '{n} নম্বর সংখ্যা',
			verify: 'যাচাই করুন',
			errorIncomplete: 'অনুগ্রহ করে ৬টি সংখ্যাই দিন।',
			errorWrong: 'কোডটি সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।',
			errorUnregistered: 'এই নম্বরটি এখনো নিবন্ধিত নয়। অনুগ্রহ করে নম্বরটি দেখে নিন।',
			errorInactive: 'এই অ্যাকাউন্টটি বন্ধ আছে। অনুগ্রহ করে ডাক্তারকে চালু করতে বলুন।',
			errorTooMany: 'অনেকবার চেষ্টা করা হয়েছে। অনুগ্রহ করে কয়েক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।',
			errorNotSetUp: 'লগইন এখনো চালু করা হয়নি। সাইটের মালিককে ডাক্তারের ইমেইল ও পাসওয়ার্ড বসাতে বলুন।',
			resend: 'আবার কোড পাঠান',
			resendIn: '{s} সেকেন্ড পরে আবার কোড পাঠানো যাবে',
			resent: 'নতুন একটি কোড পাঠানো হয়েছে।',
			demoNote: 'শুধু প্রদর্শনের জন্য: কোনো বার্তা পাঠানো হয় না। কোড ১২৩৪৫৬ দিন।',
		},
		success: {
			title: 'আপনি লগইন করেছেন',
			body: 'আপনার নম্বর যাচাই হয়েছে।',
			continue: 'ড্যাশবোর্ডে যান',
		},
		signup: {
			title: 'অ্যাকাউন্ট খুলুন',
			intro: 'রোগী হিসেবে সাইন আপ করে অ্যাপয়েন্টমেন্ট নিন, ডাক্তারের সঙ্গে কথা বলুন এবং আপনার সব কাগজপত্র এক জায়গায় রাখুন।',
			nameLabel: 'পূর্ণ নাম',
			namePlaceholder: 'আপনার পূর্ণ নাম',
			errorName: 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।',
			errorNameInvalid: 'নামে শুধু অক্ষর ব্যবহার করুন।',
			agree: { text: 'আমি {terms} ও {privacy} মেনে নিচ্ছি।', terms: 'শর্তাবলি', privacy: 'গোপনীয়তা নীতি' },
			errorTerms: 'চালিয়ে যেতে অনুগ্রহ করে সম্মতি দিন।',
			submit: 'চালিয়ে যান',
			verify: 'অ্যাকাউন্ট খুলুন',
			errorExists: 'এই নম্বরটি আগেই নিবন্ধিত। অনুগ্রহ করে লগইন করুন।',
			errorTooMany: 'অনেকবার চেষ্টা করা হয়েছে। অনুগ্রহ করে কয়েক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।',
			errorFailed: 'অ্যাকাউন্ট খোলা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
			exists: { title: 'আপনার অ্যাকাউন্ট আগেই আছে', body: '{phone} নম্বরটি আগেই নিবন্ধিত, তাই আবার সাইন আপ করতে হবে না। অনুগ্রহ করে লগইন করুন।', login: 'লগইনে যান', another: 'অন্য নম্বর দিন' },
			success: { title: 'আপনার অ্যাকাউন্ট তৈরি হয়েছে', body: 'স্বাগতম, {name}। আপনার নম্বর যাচাই হয়েছে।', continue: 'আমার ড্যাশবোর্ডে যান' },
			haveAccount: 'আগেই অ্যাকাউন্ট আছে?',
			loginLink: 'লগইন করুন',
			newHere: 'নতুন রোগী?',
			createLink: 'অ্যাকাউন্ট খুলুন',
		},
		dashboard: {
			welcome: 'স্বাগতম',
			signedInAs: '{phone} নম্বর দিয়ে লগইন করা আছে',
			signOut: 'লগআউট',
			comingSoon: 'এই ড্যাশবোর্ডটি তৈরি হচ্ছে। শিগগিরই এখানে দেখা যাবে।',
		},
	},
	sections: {
		packages: { label: 'প্যাকেজের ধরন', offline: 'অফলাইন', online: 'অনলাইন' },
		payments: { alt: 'গ্রহণযোগ্য পেমেন্ট মাধ্যম: ভিসা, মাস্টারকার্ড, আমেরিকান এক্সপ্রেস, ইউনিয়নপে, বিকাশ, নগদ, রকেট, উপায় এবং অন্যান্য ব্যাংক ও মোবাইল ওয়ালেট', payWith: 'পেমেন্ট করুন' },
		videos: { heading: 'স্বাস্থ্যবিষয়ক ভিডিও', play: 'ভিডিও চালান: {title}' },
	},
	booking: {
		type: 'পরামর্শের ধরন',
		offline: 'অফলাইন (চেম্বারে)',
		online: 'অনলাইন ভিডিও',
		chamber: 'চেম্বার',
		chamberPlaceholder: 'চেম্বার বেছে নিন',
		location: 'ঠিকানা',
		date: 'অ্যাপয়েন্টমেন্টের তারিখ',
		datePlaceholder: 'তারিখ বেছে নিন',
		dateWaiting: 'আগে চেম্বার বেছে নিন',
		time: 'খালি সময়',
		timeWaiting: 'সময় দেখতে তারিখ বেছে নিন',
		fee: 'পরামর্শ ফি',
		phone: 'ফোন নম্বর (ঐচ্ছিক)',
		errors: { chamber: 'অনুগ্রহ করে একটি চেম্বার বেছে নিন।', date: 'অনুগ্রহ করে একটি তারিখ বেছে নিন।', time: 'অনুগ্রহ করে একটি সময় বেছে নিন।' },
		periods: { morning: 'সকাল', afternoon: 'দুপুর ও বিকেল', evening: 'সন্ধ্যা' },
		pick: { title: 'তারিখ ও সময় বেছে নিন', placeholder: 'তারিখ ও সময় বেছে নিন', confirm: 'নিশ্চিত করুন', close: 'বন্ধ করুন', onlineNote: 'ভিডিও কল, যেকোনো জায়গা থেকে' },
		serial: {
			label: 'সিরিয়াল',
			booked: 'বুক হয়েছে',
			checking: 'ফাঁকা সময় দেখা হচ্ছে...',
			dayFull: 'এই দিনের সব সিরিয়াল নেওয়া হয়ে গেছে। অনুগ্রহ করে কম্পাউন্ডার বা ডাক্তারের সঙ্গে যোগাযোগ করুন, অথবা অন্য তারিখ বেছে নিন।',
			takenNow: 'এই সময়টি এইমাত্র অন্য একজন নিয়ে নিয়েছেন। অনুগ্রহ করে অন্য সময় বেছে নিন।',
			auto: 'আমরা আপনার জন্য পরবর্তী ফাঁকা সিরিয়াল ও সময় বেছে দিয়েছি (প্রতিজনের জন্য ১০ মিনিট)। চাইলে বদলাতে পারেন।',
			saved: 'আপনার সিরিয়াল নম্বর {serial}: {date}, {time}।',
		},
	},
	chambersSection: { address: 'ঠিকানা', days: 'দিন', hours: 'সময়', fee: 'ফি', online: 'অনলাইন ভিডিও পরামর্শ', onlineHint: 'ঘরে বসে, ভিডিও কলে', onlineTag: 'অনলাইন', inPerson: 'সরাসরি', how: 'কীভাবে', choose: 'এখানে সময় নিন', book: 'অ্যাপয়েন্টমেন্ট নিন', empty: 'চেম্বারের তালিকা শিগগিরই এখানে থাকবে।' },
	footerLabel: 'সাইট',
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
		chambers: 'চেম্বারের ক্যারোসেল',
		previousChambers: 'আগের স্থান',
		nextChambers: 'পরের স্থান',
	},
	back: { blog: 'ব্লগে ফিরে যান', services: 'সেবায় ফিরে যান', caseStudies: 'কেস স্টাডিতে ফিরে যান', expertise: 'বিশেষজ্ঞতার ক্ষেত্রে ফিরে যান' },
	notTranslated: 'এই পাতার বাংলা সংস্করণ শিগগিরই আসছে। নিচের লেখা আপাতত ইংরেজিতে দেখানো হচ্ছে।',
	validation: {
		name: 'অনুগ্রহ করে আপনার নাম লিখুন।',
		email: 'অনুগ্রহ করে আপনার ইমেইল লিখুন।',
		emailInvalid: 'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা লিখুন।',
		phone: 'অনুগ্রহ করে আপনার ফোন নম্বর লিখুন।',
		phoneInvalid: 'অনুগ্রহ করে সঠিক ফোন নম্বর লিখুন।',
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
