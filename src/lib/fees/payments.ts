/**
 * The ways to pay: one picture of the payment logos (cards, banks and mobile wallets), shown in two places, under the
 * consultation fees on the home page and in the footer. The pictures are logos only: the site does not take payments yet.
 * The file is in public/assets/payments; replace it under the same name to change what is shown.
 */
export const PAYMENT_LOGOS = {
	src: '/assets/payments/SSLCommerz-Payment.png',
	/** The size of the picture, so the page keeps its space while it loads. */
	width: 1513,
	height: 314,
} as const;
