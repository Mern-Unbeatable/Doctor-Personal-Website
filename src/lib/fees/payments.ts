import type { Locale } from '../i18n/locale';

/**
 * The ways to pay shown under the consultation fees. These are logos only: the site does not take payments yet.
 * The pictures in public/assets/payments are simple stand-ins; the official logo files can replace them under the
 * same names.
 */
export interface PaymentMethod {
	id: 'bkash' | 'nagad' | 'rocket' | 'upay' | 'stripe';
	/** The name in English and in Bangla, for the picture's alternative text and the small caption. */
	name: Record<Locale, string>;
	/** The kind of payment, to group the methods. */
	group: 'mobile' | 'card';
	image: string;
}

export const PAYMENT_METHODS: readonly PaymentMethod[] = [
	{ id: 'bkash', name: { en: 'bKash', bn: 'বিকাশ' }, group: 'mobile', image: '/assets/payments/bkash.svg' },
	{ id: 'nagad', name: { en: 'Nagad', bn: 'নগদ' }, group: 'mobile', image: '/assets/payments/nagad.svg' },
	{ id: 'rocket', name: { en: 'Rocket', bn: 'রকেট' }, group: 'mobile', image: '/assets/payments/rocket.svg' },
	{ id: 'upay', name: { en: 'Upay', bn: 'উপায়' }, group: 'mobile', image: '/assets/payments/upay.svg' },
	{ id: 'stripe', name: { en: 'Stripe', bn: 'স্ট্রাইপ' }, group: 'card', image: '/assets/payments/stripe.svg' },
];

export const PAYMENT_GROUPS = ['mobile', 'card'] as const;
export type PaymentGroup = (typeof PAYMENT_GROUPS)[number];

export const methodsIn = (group: PaymentGroup): PaymentMethod[] => PAYMENT_METHODS.filter((method) => method.group === group);
