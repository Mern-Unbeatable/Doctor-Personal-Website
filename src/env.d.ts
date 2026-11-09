/// <reference types="astro/client" />

declare namespace App {
	interface Locals {
		/** Set by middleware when the doctor is signed in. */
		doctor?: { email: string };
	}
}
