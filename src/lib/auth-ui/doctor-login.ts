/**
 * Doctor sign-in with only a phone number and the demo code. The demo code is public (it is printed on the page), so
 * this is for trying the site on your own computer and is NEVER allowed on a live site. A live site keeps the email
 * and password until real one-time codes are sent from a server.
 */

export interface PhoneLoginEnv {
	/** True only when the site runs on your own computer (astro dev). */
	dev: boolean;
	/** Optional: the doctor's own number. When set, only this number can sign in. */
	doctorPhone?: string;
}

/** A plus sign and 8 to 15 digits: the longest and shortest phone numbers there are. */
const E164 = /^\+\d{8,15}$/;

const digitsOf = (phone: string): string => phone.replace(/\D/g, '');

export function phoneLoginAllowed(env: PhoneLoginEnv, phone: string): boolean {
	if (!env.dev) return false;
	if (!E164.test(phone)) return false;
	const doctor = digitsOf(env.doctorPhone ?? '');
	return doctor === '' || doctor === digitsOf(phone);
}
