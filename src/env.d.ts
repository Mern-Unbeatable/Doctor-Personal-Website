/// <reference types="astro/client" />

declare namespace App {
	interface Locals {
		/** Set by middleware when the doctor is signed in. */
		doctor?: { email: string };
		/** Who is signed in to the dashboard: the doctor, or a compounder with the access the doctor gave. */
		user?: { role: 'admin' | 'compounder'; email: string; name: string; phone?: string; permissions: import('./lib/staff/permissions').Permissions };
		/** The language of this request (set by middleware). */
		locale?: import('./lib/i18n/locale').Locale;
		/** The address without the language prefix, for example /about for /bn/about. */
		pathname?: string;
	}
}
