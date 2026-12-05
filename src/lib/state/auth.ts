import { createStore } from 'zustand/vanilla';

export type BackendRole = 'DOCTOR' | 'COMPOUNDER' | 'PATIENT' | (string & {});

/** Who the backend says is signed in. Display details only: the token itself is in an httpOnly cookie, out of reach of scripts. */
export interface BackendUser {
	role: BackendRole;
	name: string;
	phone: string;
}

export interface AuthState {
	user: BackendUser | null;
	setUser: (user: BackendUser) => void;
	clear: () => void;
}

export const authStore = createStore<AuthState>()((set) => ({
	user: null,
	setUser: (user) => set({ user }),
	clear: () => set({ user: null }),
}));
