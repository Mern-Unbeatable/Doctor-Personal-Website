import { readable, type Readable } from 'svelte/store';
import type { StoreApi } from 'zustand/vanilla';

/**
 * A Zustand store as a Svelte store: `$store` in a component, `store.subscribe` anywhere else.
 * Only the picked part is watched, so a component re-renders when its own part changes and not on every change.
 */
export function toReadable<State, Picked = State>(store: StoreApi<State>, select: (state: State) => Picked = (state) => state as unknown as Picked): Readable<Picked> {
	return readable(select(store.getState()), (set) => {
		set(select(store.getState()));
		let last = select(store.getState());
		return store.subscribe((state) => {
			const next = select(state);
			if (Object.is(next, last)) return;
			last = next;
			set(next);
		});
	});
}
