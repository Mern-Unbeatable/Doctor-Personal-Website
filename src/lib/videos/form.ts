import type { Bilingual, VideoBody, VideoChanges, VideoRecord } from '../api/backend';
import { parseYoutubeId } from './content';

/** The dashboard form for a health video and its checks. The backend keeps the title in English and Bangla. */

export interface VideoForm {
	titleEn: string;
	titleBn: string;
	url: string;
}

export type VideoFormErrors = Partial<Record<'titleEn' | 'url', string>>;

export const YOUTUBE_LINK_PROBLEM = 'Paste a YouTube video link, for example https://www.youtube.com/watch?v=abcdefghijk.';

export const emptyVideoForm = (): VideoForm => ({ titleEn: '', titleBn: '', url: '' });

export const formFromVideo = (record: VideoRecord): VideoForm => ({ titleEn: record.title.en, titleBn: record.title.bn, url: record.youtubeUrl });

const titleOf = (form: VideoForm): Bilingual => ({ en: form.titleEn.trim(), bn: form.titleBn.trim() });

export function validateVideoForm(form: VideoForm): VideoFormErrors {
	const errors: VideoFormErrors = {};
	if (!form.titleEn.trim()) errors.titleEn = 'Enter the video title.';
	if (!parseYoutubeId(form.url.trim())) errors.url = YOUTUBE_LINK_PROBLEM;
	return errors;
}

export const bodyFromForm = (form: VideoForm): VideoBody => ({ title: titleOf(form), youtubeUrl: form.url.trim() });

/** Only what changed (a title is sent in both languages). */
export function changesFromForm(loaded: VideoRecord, form: VideoForm): VideoChanges {
	const now = bodyFromForm(form);
	const before = bodyFromForm(formFromVideo(loaded));
	const changes: VideoChanges = {};
	if (JSON.stringify(now.title) !== JSON.stringify(before.title)) changes.title = now.title;
	if (now.youtubeUrl !== before.youtubeUrl) changes.youtubeUrl = now.youtubeUrl;
	return changes;
}

export function videoProblemText(status: number, said: string): string {
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change the videos.';
	if (status === 404) return 'This video no longer exists. The list will be refreshed.';
	if (status === 0) return 'The server cannot be reached. Please check your connection and try again.';
	return said || 'Something went wrong. Please try again.';
}
