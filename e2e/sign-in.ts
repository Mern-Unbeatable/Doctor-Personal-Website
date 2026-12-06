import type { Page } from '@playwright/test';
import { createMockSession, MOCK_SESSION_KEY } from '../src/lib/auth-ui/session';
import { SESSION_COOKIE, signSession } from '../src/lib/auth/session';

/**
 * Signing in is the backend's job and the tests never call it. They put the result straight in the browser instead:
 * - the doctor and the compounder get the dashboard's session cookie, signed with the same secret the test server uses
 *   (AUTH_SECRET; playwright.config.ts starts the server with it);
 * - the patient gets the sign-in the patient dashboard reads from the tab (sessionStorage).
 * The real sign-in against the real backend is e2e/backend-login.spec.ts (it only runs when asked).
 */
export const TEST_AUTH_SECRET = process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32 ? process.env.AUTH_SECRET : 'e2e-test-secret-e2e-test-secret-0123456789';

/** The compounder the test run starts with (see global-setup.ts) and the patient the patient dashboard's sample data belongs to. */
export const COMPOUNDER_PHONE = process.env.COMPOUNDER_PHONE?.trim() || '+8801771771916';
export const PATIENT_PHONE = '+8801680092067';
/** The doctor's number: the dashboard shows it where the account's email used to be (the backend knows the doctor by number). */
export const DOCTOR_PHONE = '+8801712345678';

export type TestRole = 'doctor' | 'compounder' | 'patient';

const digits = (value: string) => value.replace(/\D/g, '');

/** Who a number stands for in the tests: the doctor's, the compounder's, or the patient's. */
export function roleOfNumber(number: string): TestRole {
	const tail = digits(number).slice(-10);
	if (tail === digits(COMPOUNDER_PHONE).slice(-10) || tail === '2222222222') return 'compounder';
	if (tail === '1680092066' || tail === '1111111111') return 'doctor';
	return 'patient';
}

/** Opens the page as that role is signed in. `language` decides which patient dashboard address is opened. */
export async function signInAs(page: Page, role: TestRole, options: { language?: 'en' | 'bn'; open?: boolean } = {}): Promise<void> {
	const { language = 'en', open = true } = options;
	if (role === 'patient') {
		const session = JSON.stringify(createMockSession('patient', PATIENT_PHONE, Date.now()));
		await page.addInitScript(([key, value]) => sessionStorage.setItem(key!, value!), [MOCK_SESSION_KEY, session]);
		if (open) await page.goto(language === 'bn' ? '/bn/patient' : '/patient');
		return;
	}
	const token =
		role === 'doctor'
			? signSession(DOCTOR_PHONE, TEST_AUTH_SECRET, Date.now(), 60 * 60, { role: 'admin' })
			: signSession('compounder@example.com', TEST_AUTH_SECRET, Date.now(), 60 * 60, { role: 'compounder', phone: COMPOUNDER_PHONE });
	await page.context().addCookies([{ name: SESSION_COOKIE, value: token, domain: 'localhost', path: '/', httpOnly: true, sameSite: 'Lax' }]);
	if (open) await page.goto('/dashboard');
}

/** The sign-in for a phone number the old tests typed in. */
export const signInWithNumber = (page: Page, number: string, options: { language?: 'en' | 'bn'; open?: boolean } = {}) => signInAs(page, roleOfNumber(number), options);

