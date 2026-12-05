import { get } from 'svelte/store';
import { createStore } from 'zustand/vanilla';
import { describe, expect, test } from 'vitest';
import { bookingUi } from './booking-ui';
import { toReadable } from './svelte';

describe('booking UI store', () => {
	test('stays silent until the form has chosen a tab, then follows it', () => {
		expect(bookingUi.getState().mode).toBeNull();
		const seen: unknown[] = [];
		const stop = bookingUi.subscribe((state) => seen.push(state.mode));
		bookingUi.getState().setMode('online');
		bookingUi.getState().setMode('online');
		bookingUi.getState().setMode('offline');
		stop();
		expect(seen).toEqual(['online', 'offline']);
	});
});

describe('toReadable', () => {
	const counter = () => createStore<{ count: number; other: number }>()(() => ({ count: 0, other: 0 }));

	test('gives the current value and the later ones', () => {
		const store = counter();
		const readable = toReadable(store, (state) => state.count);
		const seen: number[] = [];
		const stop = readable.subscribe((value) => seen.push(value));
		store.setState({ count: 1 });
		store.setState({ count: 2 });
		stop();
		expect(seen).toEqual([0, 1, 2]);
		expect(get(readable)).toBe(2);
	});

	test('does not wake on a change to another part of the state', () => {
		const store = counter();
		const seen: number[] = [];
		const stop = toReadable(store, (state) => state.count).subscribe((value) => seen.push(value));
		store.setState({ other: 5 });
		stop();
		expect(seen).toEqual([0]);
	});
});
