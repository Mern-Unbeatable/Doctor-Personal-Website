import { QueryClient } from '@tanstack/svelte-query';
import { isApiError } from './client';

const STALE_MS = 30_000;
const GARBAGE_MS = 5 * 60_000;
const MAX_RETRIES = 2;

/** A refused request (a 4xx) will be refused again: only a server fault or a dropped connection is worth another try. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
	if (isApiError(error) && error.status >= 400 && error.status < 500) return false;
	return failureCount < MAX_RETRIES;
}

export const createQueryClient = (): QueryClient =>
	new QueryClient({
		defaultOptions: {
			queries: { staleTime: STALE_MS, gcTime: GARBAGE_MS, retry: shouldRetry, refetchOnWindowFocus: false },
			// A write is never repeated on its own: the person decides.
			mutations: { retry: false },
		},
	});

let shared: QueryClient | undefined;

/**
 * The cache the page's islands share (each Astro island is its own Svelte root, so a context provider cannot span them).
 * On the server every call gets a fresh client: a module-wide cache there would leak one visitor's data to the next.
 */
export function getQueryClient(): QueryClient {
	if (typeof window === 'undefined') return createQueryClient();
	return (shared ??= createQueryClient());
}
