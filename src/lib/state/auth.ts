import { createJSONStorage, persist } from 'zustand/middleware';
import { cookieStorage } from './cookie-storage';
import { createStore } from 'zustand/vanilla';

export type BackendRole = 'DOCTOR' | 'COMPOUNDER' | 'PATIENT' | (string & {});

export interface BackendUser {
	id: string;
	role: BackendRole;
	name: string;
	phone: string;
	countryCode: string;
}

/** Who is signed in to the backend: the token it gave, when that ends, and the person. */
export interface AuthState {
	token: string | null;
	/** ISO time the backend gave: after it the token is no longer sent. */
	expiresAt: string | null;
	user: BackendUser | null;
	signIn: (session: { token: string; expiresAt: string; user: BackendUser }) => void;
	signOut: () => void;
}

export const STORAGE_KEY = 'doctor-backend-session';

/** A token past its time is as good as none. */
export function isLive(state: Pick<AuthState, 'token' | 'expiresAt'>, now = Date.now()): boolean {
	if (!state.token) return false;
	const ends = state.expiresAt ? Date.parse(state.expiresAt) : Number.NaN;
	return Number.isNaN(ends) || ends > now;
}

/**
 * Kept in a cookie of this website (see ./cookie-storage.ts): it lasts until the backend's token ends, in every tab, and is
 * removed when the person signs out. On the server (or when cookies are blocked) there is nowhere to keep it, so the store
 * simply lives in memory.
 */
const storage = createJSONStorage<Pick<AuthState, 'token' | 'expiresAt' | 'user'>>(cookieStorage);

export const authStore = createStore<AuthState>()(
	persist(
		(set) => ({
			token: null,
			expiresAt: null,
			user: null,
			signIn: ({ token, expiresAt, user }) => set({ token, expiresAt, user }),
			signOut: () => set({ token: null, expiresAt: null, user: null }),
		}),
		{ name: STORAGE_KEY, storage, partialize: ({ token, expiresAt, user }) => ({ token, expiresAt, user }) },
	),
);

/** The token to send, or null when there is none or it has ended. */
export const liveToken = (): string | null => {
	const state = authStore.getState();
	return isLive(state) ? state.token : null;
};
