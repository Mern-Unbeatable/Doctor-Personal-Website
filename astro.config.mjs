// @ts-check
import node from '@astrojs/node';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// Set PUBLIC_SITE_URL (e.g. https://www.drkamrul.com) before production build.
const site = process.env.PUBLIC_SITE_URL || 'https://www.drkamrul.com';

/**
 * The site sits behind a reverse proxy (Coolify / Traefik) that terminates https and forwards the real
 * host and protocol. Trust those headers, so form posts from https pages pass the same-origin check.
 * Restrict it with ALLOWED_HOSTS="clinic.example,www.clinic.example" (comma separated) once the domain is set.
 */
const allowedHosts = (process.env.ALLOWED_HOSTS ?? '')
	.split(',')
	.map((host) => host.trim())
	.filter(Boolean);

export default defineConfig({
	site,
	// Every page is rendered on the server, so content saved in the dashboard shows up straight away.
	output: 'server',
	adapter: node({ mode: 'standalone' }),
	security: {
		allowedDomains: allowedHosts.length > 0 ? allowedHosts.map((hostname) => ({ hostname })) : [{}],
	},
	integrations: [svelte()],
	prefetch: {
		prefetchAll: true,
		defaultStrategy: 'viewport',
	},
	build: {
		inlineStylesheets: 'auto',
	},
	vite: {
		plugins: [tailwindcss()],
		build: {
			cssMinify: true,
			modulePreload: { polyfill: false },
		},
	},
});
