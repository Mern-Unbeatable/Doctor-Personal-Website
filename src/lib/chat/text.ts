import type { Locale } from '../i18n/locale';
import { FIXED_NUMBERS } from '../auth/fixed-numbers';

/** Words for the WhatsApp button (public site, both languages) and the doctor's chat window. */
export interface ChatText {
	open: string;
	close: string;
	whatsapp: string;
	whatsappLabel: string;
	whatsappMessage: string;
	chat: string;
	title: string;
	subtitle: string;
	welcome: string;
	suggestions: string[];
	placeholder: string;
	send: string;
	closeChat: string;
	thinking: string;
	disclaimer: string;
	errors: Record<'not-configured' | 'busy' | 'refused' | 'failed' | 'offline', string>;
	restart: string;
	/** Friendly names for the site pages the assistant links to. */
	pages: Record<string, string>;
}

export const CHAT_EN: ChatText = {
	open: 'Contact options',
	close: 'Close contact options',
	whatsapp: 'WhatsApp',
	whatsappLabel: 'Chat on WhatsApp',
	whatsappMessage: 'Hello Dr. Thomas, I would like to ask about an appointment.',
	chat: 'Ask our assistant',
	title: 'Clinic assistant',
	subtitle: 'Usually replies in a few seconds',
	welcome: 'Hello! I can help with services, fees, chamber hours and booking. What would you like to know?',
	suggestions: ['What are the consultation fees?', 'When and where are the chambers?', 'How do I book an appointment?'],
	placeholder: 'Type your question',
	send: 'Send',
	closeChat: 'Close chat',
	thinking: 'Typing',
	disclaimer: 'Information only, not medical advice. In an emergency call 999.',
	errors: {
		'not-configured': 'The assistant is not switched on yet. Please message us on WhatsApp instead.',
		busy: 'Many people are asking right now. Please try again in a few minutes, or message us on WhatsApp.',
		refused: 'I cannot help with that here. Please message the clinic on WhatsApp.',
		failed: 'Something went wrong. Please try again, or message us on WhatsApp.',
		offline: 'You seem to be offline. Check your connection and try again.',
	},
	restart: 'New chat',
	pages: {
		'/book-appointment': 'Book an appointment',
		'/services': 'Services',
		'/areas-of-expertise': 'Areas of expertise',
		'/faq': 'FAQ',
		'/contact': 'Contact',
		'/about': 'About the doctor',
	},
};

export const CHAT_BN: ChatText = {
	open: 'যোগাযোগের উপায়',
	close: 'যোগাযোগের উপায় বন্ধ করুন',
	whatsapp: 'হোয়াটসঅ্যাপ',
	whatsappLabel: 'হোয়াটসঅ্যাপে কথা বলুন',
	whatsappMessage: 'ডা. থমাস, আমি অ্যাপয়েন্টমেন্ট সম্পর্কে জানতে চাই।',
	chat: 'সহকারীকে জিজ্ঞাসা করুন',
	title: 'ক্লিনিক সহকারী',
	subtitle: 'সাধারণত কয়েক সেকেন্ডে উত্তর দেয়',
	welcome: 'স্বাগতম! সেবা, ফি, চেম্বারের সময় ও অ্যাপয়েন্টমেন্ট নিয়ে আমি সাহায্য করতে পারি। কী জানতে চান?',
	suggestions: ['পরামর্শ ফি কত?', 'চেম্বার কোথায় ও কখন?', 'কীভাবে অ্যাপয়েন্টমেন্ট নেব?'],
	placeholder: 'আপনার প্রশ্ন লিখুন',
	send: 'পাঠান',
	closeChat: 'চ্যাট বন্ধ করুন',
	thinking: 'লিখছে',
	disclaimer: 'শুধু তথ্যের জন্য, চিকিৎসা-পরামর্শ নয়। জরুরি অবস্থায় ৯৯৯-এ ফোন করুন।',
	errors: {
		'not-configured': 'সহকারী এখনো চালু হয়নি। অনুগ্রহ করে হোয়াটসঅ্যাপে বার্তা পাঠান।',
		busy: 'এই মুহূর্তে অনেকে প্রশ্ন করছেন। কয়েক মিনিট পরে আবার চেষ্টা করুন, অথবা হোয়াটসঅ্যাপে বার্তা পাঠান।',
		refused: 'এখানে এ বিষয়ে সাহায্য করতে পারছি না। অনুগ্রহ করে হোয়াটসঅ্যাপে ক্লিনিকে বার্তা পাঠান।',
		failed: 'কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন, অথবা হোয়াটসঅ্যাপে বার্তা পাঠান।',
		offline: 'আপনি সম্ভবত অফলাইনে আছেন। সংযোগ দেখে আবার চেষ্টা করুন।',
	},
	restart: 'নতুন চ্যাট',
	pages: {
		'/book-appointment': 'অ্যাপয়েন্টমেন্ট নিন',
		'/services': 'সেবাসমূহ',
		'/areas-of-expertise': 'বিশেষজ্ঞতার ক্ষেত্র',
		'/faq': 'সাধারণ প্রশ্ন',
		'/contact': 'যোগাযোগ',
		'/about': 'ডাক্তার সম্পর্কে',
	},
};

export const chatText = (locale: Locale): ChatText => (locale === 'bn' ? CHAT_BN : CHAT_EN);

/** wa.me wants the number as digits only, with the country code. */
export function whatsappLink(message: string, phone: string = FIXED_NUMBERS.doctor): string {
	return `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
}
