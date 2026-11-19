import { writable } from 'svelte/store';

/** A short message that appears in a corner for a few seconds ("The document was updated."). One list for the whole page. */
export type ToastKind = 'success' | 'error';
export interface Toast {
	id: number;
	message: string;
	kind: ToastKind;
}

const SUCCESS_MS = 4000;
const ERROR_MS = 7000;
const MAX_SHOWN = 3;

export const toasts = writable<Toast[]>([]);

let counter = 0;

export const dismissToast = (id: number): void => toasts.update((list) => list.filter((item) => item.id !== id));

/** Shows a message and removes it by itself after a few seconds. The newest ones stay when many come at once. */
export function showToast(message: string, kind: ToastKind = 'success'): number {
	counter += 1;
	const id = counter;
	toasts.update((list) => [...list, { id, message, kind }].slice(-MAX_SHOWN));
	setTimeout(() => dismissToast(id), kind === 'error' ? ERROR_MS : SUCCESS_MS);
	return id;
}
