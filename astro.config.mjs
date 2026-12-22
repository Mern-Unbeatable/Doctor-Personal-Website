// @ts-check
import node from '@astrojs/node';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// Set PUBLIC_SITE_URL (e.g. https://doccloser.com) as a build variable; canonical and social preview links need it.
const site = process.env.PUBLIC_SITE_URL?.trim() || undefined;

/**
 * The site sits behind a reverse proxy (Coolify / Traefik) that terminates https and forwards the real
 * host and protocol. Trust those headers, so form posts from https pages pass the same-origin check.
 * Restrict it with ALLOWED_HOSTS="doccloser.com,www.doccloser.com" (comma separated) once the domain is set.
 */
const allowedHosts = (process.env.ALLOWED_HOSTS ?? '')
	.split(',')
	.map((host) => host.trim())
	.filter(Boolean);

export default defineConfig({
	site,
	output: 'server',
	adapter: node({ mode: 'standalone' }),
	security: {
		allowedDomains: allowedHosts.length > 0 ? allowedHosts.map((hostname) => ({ hostname })) : [{}],
	},
	integrations: [svelte()],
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
