import { VIDEOS, type VideoItem } from '../videos/content';
import { VIDEOS_BN } from './bn/videos';
import type { Locale } from './locale';

/** The sample videos in the visitor's language. English is the default. */
export const getVideos = (locale: Locale): readonly VideoItem[] =>
	locale === 'bn'
		? VIDEOS.map((video) => {
				const text = VIDEOS_BN[video.id];
				return text ? { ...video, title: text.title, thumbnail: { ...video.thumbnail, alt: text.alt } } : video;
			})
		: VIDEOS;
