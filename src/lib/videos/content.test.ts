import { describe, expect, test } from 'vitest';
import { parseYoutubeId, youtubeThumbnailUrl, youtubeWatchUrl } from './content';
import { VIDEOS } from './sample';

const ID = 'jNQXAC9IVRw';

describe('parseYoutubeId', () => {
	test('reads the id from every common YouTube address', () => {
		expect(parseYoutubeId(`https://www.youtube.com/watch?v=${ID}`)).toBe(ID);
		expect(parseYoutubeId(`https://youtube.com/watch?v=${ID}&t=30s`)).toBe(ID);
		expect(parseYoutubeId(`https://m.youtube.com/watch?v=${ID}`)).toBe(ID);
		expect(parseYoutubeId(`https://youtu.be/${ID}`)).toBe(ID);
		expect(parseYoutubeId(`https://youtu.be/${ID}?si=abc`)).toBe(ID);
		expect(parseYoutubeId(`https://www.youtube.com/shorts/${ID}`)).toBe(ID);
		expect(parseYoutubeId(`https://www.youtube.com/embed/${ID}`)).toBe(ID);
		expect(parseYoutubeId(`https://www.youtube.com/live/${ID}`)).toBe(ID);
	});

	test('anything that is not a YouTube video gives null', () => {
		expect(parseYoutubeId('')).toBeNull();
		expect(parseYoutubeId('not a url')).toBeNull();
		expect(parseYoutubeId('https://example.com/watch?v=jNQXAC9IVRw')).toBeNull();
		expect(parseYoutubeId('https://www.youtube.com/@channel')).toBeNull();
		expect(parseYoutubeId('https://www.youtube.com/watch?v=short')).toBeNull();
		expect(parseYoutubeId('javascript:alert(1)')).toBeNull();
	});
});

describe('YouTube addresses', () => {
	test('the watch address and the picture address are built from the id', () => {
		expect(youtubeWatchUrl(ID)).toBe(`https://www.youtube.com/watch?v=${ID}`);
		expect(youtubeThumbnailUrl(ID)).toBe(`https://i.ytimg.com/vi/${ID}/hqdefault.jpg`);
	});
});

describe('sample videos', () => {
	test('there are at least three, each with its own address, title and picture', () => {
		expect(VIDEOS.length).toBeGreaterThanOrEqual(3);
		expect(new Set(VIDEOS.map((video) => video.id)).size).toBe(VIDEOS.length);
		for (const video of VIDEOS) {
			expect(video.title.trim()).not.toBe('');
			expect(parseYoutubeId(video.url), video.id).not.toBeNull();
			expect(video.thumbnail.src).toMatch(/^\/assets\//);
			expect(video.thumbnail.alt.trim()).not.toBe('');
		}
	});
});
