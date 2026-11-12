import { localePath, type Locale } from '../i18n/locale';

/** The three kinds of people who can sign in. "staff" is the compounder / receptionist. */
export const LOGIN_ROLES = ['doctor', 'patient', 'staff'] as const;
export type LoginRole = (typeof LOGIN_ROLES)[number];

export function isLoginRole(value: unknown): value is LoginRole {
	return typeof value === 'string' && (LOGIN_ROLES as readonly string[]).includes(value);
}

/** Where each role lands after signing in. The doctor goes to the existing admin dashboard. */
export const ROLE_DASHBOARD: Record<LoginRole, string> = {
	doctor: '/dashboard',
	patient: '/patient',
	staff: '/staff',
};

export const SIGN_IN_PATH = '/sign-in';

export const signInPath = (role: LoginRole, locale: Locale): string => localePath(`${SIGN_IN_PATH}/${role}`, locale);
