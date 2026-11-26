import type { Locale } from '../i18n/locale';
import { FIXED_NUMBERS } from '../auth/fixed-numbers';

/** The WhatsApp button on the public site, in both site languages. */
export interface WhatsappText {
	label: string;
	message: string;
}

export const WHATSAPP_EN: WhatsappText = {
	label: 'Chat on WhatsApp',
	message: 'Hello Dr. Thomas, I would like to ask about an appointment.',
};

export const WHATSAPP_BN: WhatsappText = {
	label: 'হোয়াটসঅ্যাপে কথা বলুন',
	message: 'ডা. থমাস, আমি অ্যাপয়েন্টমেন্ট সম্পর্কে জানতে চাই।',
};

export const whatsappText = (locale: Locale): WhatsappText => (locale === 'bn' ? WHATSAPP_BN : WHATSAPP_EN);

/** wa.me wants the number as digits only, with the country code. */
export function whatsappLink(message: string, phone: string = FIXED_NUMBERS.doctor): string {
	return `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
}

/** Words for the doctor's assistant in the dashboard (the dashboard is in English). */
export interface ChatText {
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

export const ADMIN_CHAT: ChatText = {
	chat: 'Open the assistant',
	title: 'Dashboard assistant',
	subtitle: 'Knows your website content',
	welcome:
		'Hello Dr. Thomas! I can draft blog posts and FAQ answers, put your text into Bangla, and check what your website says about fees, chambers and services. What shall we work on?',
	suggestions: [
		'Draft a new FAQ answer about online consultations',
		'Put my FAQ answers into Bangla',
		'Check my fees and chamber hours for anything unclear',
		'Write a short blog intro on managing diabetes',
	],
	placeholder: 'Ask or give a task',
	send: 'Send',
	closeChat: 'Close the assistant',
	thinking: 'Writing',
	disclaimer: 'Drafts only. Read them before you publish anything.',
	errors: {
		'not-configured': 'The assistant is not switched on yet. Add ANTHROPIC_API_KEY in the server settings (Coolify), then try again.',
		busy: 'Too many requests just now. Please try again in a few minutes.',
		refused: 'The assistant cannot help with that request.',
		failed: 'Something went wrong. Please try again.',
		offline: 'You seem to be offline. Check your connection and try again.',
	},
	restart: 'New chat',
	pages: {
		'/book-appointment': 'Book an appointment',
		'/services': 'Services',
		'/areas-of-expertise': 'Areas of expertise',
		'/faq': 'FAQ',
		'/contact': 'Contact',
		'/about': 'About page',
	},
};
