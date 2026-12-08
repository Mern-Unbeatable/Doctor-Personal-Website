import { PATHS } from '../api/paths';
import { backendEnabled, callBackend } from '../auth/backend-server';
import type { AboutRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import { toAboutPage } from './convert';
import type { AboutPage } from './page';

/**
 * Server-only. The About page comes from the separate backend (GET /api/about without a token), read on the server so the page
 * arrives with it in it. Without a saved page every text is empty.
 */

export async function fetchAboutRecord(): Promise<AboutRecord | null> {
	if (!backendEnabled()) return null;
	const answer = await callBackend(PATHS.backend.about);
	const item = answer.data as Partial<AboutRecord>;
	return answer.status === 200 && typeof item.pageTitle === 'object' && item.pageTitle !== null ? (item as AboutRecord) : null;
}

export async function getAbout(locale: Locale = 'en'): Promise<AboutPage> {
	return toAboutPage(await fetchAboutRecord(), locale);
}
