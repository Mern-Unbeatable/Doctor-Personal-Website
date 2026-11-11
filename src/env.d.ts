/// <reference types="astro/client" />

declare namespace App {
	interface Locals {
		/** Set by middleware when the doctor is signed in. */
		doctor?: { email: string };
		/** The language of this request (set by middleware). */
		locale?: import('./lib/i18n/locale').Locale;
		/** The address without the language prefix, for example /about for /bn/about. */
		pathname?: string;
	}
}
