/// <reference types="astro/client" />

interface ImportMetaEnv {
	/** The DocCloser backend address (no trailing slash), used by the server only. */
	readonly BACKEND_API_URL?: string;
	/** Public address of the site, used for canonical and social preview links. */
	readonly PUBLIC_SITE_URL?: string;
}
