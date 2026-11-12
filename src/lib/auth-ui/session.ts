import { isLoginRole, type LoginRole } from './roles';

/**
 * A mock sign-in, kept in the browser tab only. It exists to show the three dashboards before a server is connected;
 * it protects nothing. Real sessions and role checks belong to the backend phase.
 */
export const MOCK_SESSION_KEY = 'mock-auth-session';

export interface MockSession {
	role: LoginRole;
	phone: string;
	signedInAt: number;
}

export interface SessionStorageLike {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
	removeItem(key: string): void;
}

export const createMockSession = (role: LoginRole, phone: string, now: number): MockSession => ({ role, phone, signedInAt: now });

export const saveMockSession = (storage: SessionStorageLike, session: MockSession): void => storage.setItem(MOCK_SESSION_KEY, JSON.stringify(session));

export const clearMockSession = (storage: SessionStorageLike): void => storage.removeItem(MOCK_SESSION_KEY);

function parseSession(text: string | null): MockSession | null {
	if (!text) return null;
	try {
		const value = JSON.parse(text) as Partial<MockSession>;
		const valid = isLoginRole(value.role) && typeof value.phone === 'string' && typeof value.signedInAt === 'number';
		return valid ? (value as MockSession) : null;
	} catch {
		return null;
	}
}

/** The saved session, only if it belongs to `role`. */
export function readMockSession(storage: SessionStorageLike, role: LoginRole): MockSession | null {
	const session = parseSession(storage.getItem(MOCK_SESSION_KEY));
	return session?.role === role ? session : null;
}
