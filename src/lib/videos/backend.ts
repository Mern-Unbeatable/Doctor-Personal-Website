import { PATHS, withQuery } from '../api/paths';
import { backendEnabled, callBackend } from '../auth/backend-server';
import type { VideoRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import type { VideoItem } from './content';
import { toVideoItem } from './convert';

/**
 * Server-only. The health videos come from the separate backend (GET /api/health-videos without a token), read on the server so
 * the page arrives with them in it. The backend's order is kept (the doctor moves a video up or down).
 */

const PAGE_SIZE = 50;
const MAX_PAGES = 10;

const isRecord = (value: unknown): value is VideoRecord => {
	const item = value as Partial<VideoRecord> | null;
	return typeof item?.id === 'string' && typeof item.youtubeUrl === 'string' && typeof item.title === 'object' && item.title !== null;
};

/** Every video. Empty when the backend cannot be reached. */
export async function fetchVideoRecords(): Promise<VideoRecord[]> {
	if (!backendEnabled()) return [];
	const records: VideoRecord[] = [];
	for (let page = 1; page <= MAX_PAGES; page += 1) {
		const answer = await callBackend(withQuery(PATHS.backend.videos, { page, limit: PAGE_SIZE }));
		if (answer.status !== 200 || !Array.isArray(answer.data.items)) break;
		records.push(...answer.data.items.filter(isRecord));
		const total = typeof answer.data.total === 'number' ? answer.data.total : 0;
		if (page * PAGE_SIZE >= total) break;
	}
	return records;
}

export async function getVideos(locale: Locale = 'en'): Promise<VideoItem[]> {
	return (await fetchVideoRecords()).map((record) => toVideoItem(record, locale));
}
