import { describe, expect, test } from 'vitest';
import { toVideoItem } from './convert';
import { bodyFromForm, changesFromForm, emptyVideoForm, formFromVideo, validateVideoForm, YOUTUBE_LINK_PROBLEM } from './form';
import { SAMPLE_VIDEO_RECORDS } from './sample';
import { youtubeThumbnailUrl } from './content';

const record = () => structuredClone(SAMPLE_VIDEO_RECORDS[0]!);

describe('a health video as the Blog page shows it', () => {
	test('it has the title, the link and the picture the doctor uploaded', () => {
		const video = toVideoItem(record(), 'en');
		expect(video).toMatchObject({ id: record().id, title: record().title.en, url: record().youtubeUrl });
		expect(video.thumbnail.src).toBe(record().imageUrl);
	});

	test('without an uploaded picture it uses the one YouTube has for the video', () => {
		const video = toVideoItem({ ...record(), imageUrl: null, imageAlt: null }, 'en');
		expect(video.thumbnail.src).toBe(youtubeThumbnailUrl(record().youtubeId));
		expect(video.thumbnail.alt).toBe(record().title.en);
	});

	test('the Bangla page uses the Bangla title and falls back to English', () => {
		expect(toVideoItem({ ...record(), title: { en: 'English', bn: 'বাংলা' } }, 'bn').title).toBe('বাংলা');
		expect(toVideoItem({ ...record(), title: { en: 'English', bn: '' } }, 'bn').title).toBe('English');
	});
});

describe('the video form', () => {
	test('the saved video fills the form, and an unchanged form changes nothing', () => {
		const video = record();
		expect(changesFromForm(video, formFromVideo(video))).toEqual({});
	});

	test('a change sends only what changed, the title in both languages', () => {
		const video = record();
		const form = { ...formFromVideo(video), titleEn: 'New title', titleBn: 'নতুন' };
		expect(changesFromForm(video, form)).toEqual({ title: { en: 'New title', bn: 'নতুন' } });
		expect(changesFromForm(video, { ...formFromVideo(video), url: 'https://youtu.be/dQw4w9WgXcQ' })).toEqual({ youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ' });
	});

	test('the title and a YouTube link are needed', () => {
		expect(validateVideoForm(emptyVideoForm())).toEqual({ titleEn: 'Enter the video title.', url: YOUTUBE_LINK_PROBLEM });
		expect(validateVideoForm({ titleEn: 'x', titleBn: '', url: 'https://example.com/watch?v=jNQXAC9IVRw' })).toHaveProperty('url');
		expect(validateVideoForm({ titleEn: 'x', titleBn: '', url: ' https://youtu.be/jNQXAC9IVRw ' })).toEqual({});
		expect(bodyFromForm({ titleEn: ' x ', titleBn: '', url: ' https://youtu.be/jNQXAC9IVRw ' })).toEqual({ title: { en: 'x', bn: '' }, youtubeUrl: 'https://youtu.be/jNQXAC9IVRw' });
	});
});
