import { defineConfig, devices } from '@playwright/test';
import { MOCK_BACKEND_URL } from './e2e/mock-backend';
import { TEST_AUTH_SECRET } from './e2e/sign-in';

export default defineConfig({
	testDir: './e2e',
	// The test compounder gets every area for the run (a real one starts with none); see the file.
	globalSetup: './e2e/global-setup.ts',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	workers: process.env.CI ? 2 : undefined,
	reporter: 'list',
	use: {
		// Match Astro's default host — Windows often binds localhost, not 127.0.0.1.
		baseURL: 'http://localhost:4321',
		trace: 'on-first-retry',
	},
	projects: [
		{
			name: 'chromium',
			testIgnore: /dashboard-crud/,
			use: { ...devices['Desktop Chrome'] },
		},
		{
			// These tests create, edit and delete real content, so they run alone after everything else.
			name: 'crud',
			testMatch: /dashboard-crud/,
			dependencies: ['chromium'],
			fullyParallel: false,
			workers: 1,
			use: { ...devices['Desktop Chrome'] },
		},
	],
	webServer: {
		command: 'npm run dev -- --host localhost --port 4321',
		url: 'http://localhost:4321/',
		timeout: 120_000,
		reuseExistingServer: !process.env.CI,
		// The backend does the signing in and the tests never call it: they start from a ready-made session signed with this secret
		// (see e2e/sign-in.ts), so the server must use the same AUTH_SECRET. The FAQ is read from the backend, so the server is
		// pointed at a small stand-in for it (e2e/mock-backend.ts, started by global-setup.ts). A dev server that is already running is
		// reused as it is, so start it with the same AUTH_SECRET and BACKEND_API_URL.
		env: { AUTH_SECRET: TEST_AUTH_SECRET, BACKEND_API_URL: MOCK_BACKEND_URL },
	},
});
