import { localePath, type Locale } from '../i18n/locale';

/** The three kinds of people who can sign in. "staff" is the compounder / receptionist. */
export const LOGIN_ROLES = ['doctor', 'patient', 'staff'] as const;
export type LoginRole = (typeof LOGIN_ROLES)[number];

export function isLoginRole(value: unknown): value is LoginRole {
	return typeof value === 'string' && (LOGIN_ROLES as readonly string[]).includes(value);
}

/** Where each role lands after signing in. The doctor and the compounder both open the dashboard; what a compounder sees depends on the access the doctor gave. */
export const ROLE_DASHBOARD: Record<LoginRole, string> = {
	doctor: '/dashboard',
	patient: '/patient',
	staff: '/dashboard',
};

export const SIGN_IN_PATH = '/sign-in';

/** The one login page for everyone. It is the same page in both languages: Bangla is asked for with ?lang=bn. */
export const LOGIN_PAGE = '/login';
export const loginPath = (locale: Locale): string => (locale === 'bn' ? `${LOGIN_PAGE}?lang=bn` : LOGIN_PAGE);

/** The page where a new patient signs up. Like the login page, one address with ?lang=bn for Bangla. */
export const SIGNUP_PAGE = '/signup';
export const signupPath = (locale: Locale): string => (locale === 'bn' ? `${SIGNUP_PAGE}?lang=bn` : SIGNUP_PAGE);

/** Kept for the old sign-in addresses, which now lead to the login page. */
export const signInPath = (_role: LoginRole, locale: Locale): string => loginPath(locale);
