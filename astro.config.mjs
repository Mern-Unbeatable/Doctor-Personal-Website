// @ts-check
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// Set PUBLIC_SITE_URL (e.g. https://www.drkamrul.com) before production deploy.
const site = process.env.PUBLIC_SITE_URL || 'https://www.drkamrul.com';

export default defineConfig({
	site,
	adapter: vercel(),
	integrations: [
		svelte(),
		sitemap({ filter: (page) => !/\/(login|logout|dashboard)(\/|$)/.test(page) }),
	],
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
