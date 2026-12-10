/** Response headers sent with every page (the host no longer adds them for us). */
export const SECURITY_HEADERS = {
	'X-Content-Type-Options': 'nosniff',
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'X-Frame-Options': 'DENY',
	// camera and microphone must be allowed on this site, or the browser never shows Allow for a call.
	'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=()',
} as const;
