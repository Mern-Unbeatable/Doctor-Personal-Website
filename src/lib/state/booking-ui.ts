import { createStore } from 'zustand/vanilla';
import type { ConsultationType } from '../booking/selection';

/**
 * What the booking form tells the rest of the booking page. The form and the chamber cards are separate Astro islands,
 * so they cannot share props: both read this one store instead (it replaces the old window event).
 */
export interface BookingUiState {
	/** The form's Offline / Online tab: the cards list that kind of place only. Null until the form has woken up (the server's list stands till then). */
	mode: ConsultationType | null;
	setMode: (mode: ConsultationType) => void;
}

export const bookingUi = createStore<BookingUiState>()((set) => ({
	mode: null,
	setMode: (mode) => set((state) => (state.mode === mode ? state : { mode })),
}));
