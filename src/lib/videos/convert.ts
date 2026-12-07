import type { VideoRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import { pick } from '../fees/convert';
import { youtubeThumbnailUrl, type VideoItem } from './content';

/** Pure conversions between what the backend keeps for a health video and what the Blog page shows. */

/** A video for the page: its picture is the one the doctor uploaded, or the one YouTube has for it. */
export function toVideoItem(record: VideoRecord, locale: Locale): VideoItem {
	const title = pick(record.title, locale);
	return {
		id: record.id,
		title,
		url: record.youtubeUrl,
		thumbnail: { src: record.imageUrl ?? (record.youtubeId ? youtubeThumbnailUrl(record.youtubeId) : ''), alt: record.imageAlt?.trim() || title },
	};
}
