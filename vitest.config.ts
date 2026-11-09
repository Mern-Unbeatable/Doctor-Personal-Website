/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
	// Its own cache, so running unit tests never invalidates a running dev server's optimized dependencies.
	cacheDir: 'node_modules/.vite-vitest',
	test: {
		name: 'unit',
		include: ['src/**/*.{test,spec}.{ts,js}'],
		environment: 'node',
		pool: 'threads',
		isolate: true,
		clearMocks: true,
		restoreMocks: true,
		maxWorkers: process.env.CI ? 2 : undefined,
	},
});
