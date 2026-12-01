import { describe, expect, test } from 'vitest';
import { VIDEOS, youtubeThumbnailUrl } from '../videos/content';
import { getAdminConfig, type AdminConfig } from './admin-config';
import { cleanValue } from './schema';
import { mayOpenDashboardPath, mayUseAdminApi } from '../staff/dashboard-access';

const config = getAdminConfig('videos') as unknown as AdminConfig<(typeof VIDEOS)[number]>;
const BLANK_PICTURE = { src: '', alt: '', width: 0, height: 0 };
const ID = 'jNQXAC9IVRw';

describe('Health Videos in the dashboard', () => {
	test('the form has a title, a YouTube link and an optional picture', () => {
		const fields = config.fields({ services: [] });
		expect(fields.map((field) => [field.key, 'required' in field && field.required === true])).toEqual([
			['title', true],
			['url', true],
			['picture', false],
		]);
	});

	test('every sample video fills the form and saves back unchanged', () => {
		for (const video of VIDEOS) {
			const saved = config.fromForm(config.toForm(video), video, VIDEOS);
			expect(saved.id).toBe(video.id);
			expect(saved.url).toBe(video.url);
			expect(saved.thumbnail.src).toBe(video.thumbnail.src);
		}
	});

	test('a video with no picture gets the one YouTube shows, and the form still shows the picture as empty', () => {
		const saved = config.fromForm({ title: 'Heart care', url: `https://youtu.be/${ID}`, picture: BLANK_PICTURE }, undefined, VIDEOS);
		expect(saved.thumbnail).toEqual({ src: youtubeThumbnailUrl(ID), alt: 'Heart care' });
		expect(saved.id).toBe('heart-care');
		expect((config.toForm(saved).picture as { src: string }).src).toBe('');
	});

	test('an uploaded picture is kept, with the title as its description when none is written', () => {
		const picture = { src: '/uploads/own.webp', alt: '', width: 10, height: 10 };
		const saved = config.fromForm({ title: 'Own picture', url: `https://www.youtube.com/watch?v=${ID}`, picture }, undefined, VIDEOS);
		expect(saved.thumbnail).toEqual({ src: '/uploads/own.webp', alt: 'Own picture' });
	});

	test('a link that is not a YouTube video is refused with a message on the link field', () => {
		expect(config.validate!({ url: 'https://example.com/video' }).url).toMatch(/YouTube/);
		expect(config.validate!({ url: 'not a link' }).url).toMatch(/YouTube/);
		expect(config.validate!({ url: `https://www.youtube.com/shorts/${ID}` })).toEqual({});
	});

	test('the Bangla form takes the title and the picture description, and shows the link and picture shared with the English', () => {
		const fields = config.bn!.fields;
		expect(fields.map((field) => field.key)).toEqual(['title', 'url', 'picture', 'thumbnail']);
		expect(fields.filter((field) => field.shared).map((field) => field.key)).toEqual(['url', 'picture']);
		const { errors } = cleanValue(fields, { title: 'শিরোনাম', thumbnail: { alt: 'বিবরণ' } });
		expect(errors).toEqual({});
	});
});

describe('who can manage the videos', () => {
	const blogOnly = { blog: ['view', 'create', 'edit', 'delete'] } as const;
	test('a compounder with the Blog permission can open the page and add, change and delete a video', () => {
		expect(mayOpenDashboardPath(blogOnly, '/dashboard/videos')).toBe(true);
		expect(mayUseAdminApi(blogOnly, 'POST', '/api/admin/videos')).toBe(true);
		expect(mayUseAdminApi(blogOnly, 'PUT', '/api/admin/videos/some-id')).toBe(true);
		expect(mayUseAdminApi(blogOnly, 'DELETE', '/api/admin/videos/some-id')).toBe(true);
	});

	test('a compounder without the Blog permission cannot', () => {
		const faqOnly = { faq: ['view', 'add'] } as const;
		expect(mayOpenDashboardPath(faqOnly, '/dashboard/videos')).toBe(false);
		expect(mayUseAdminApi(faqOnly, 'POST', '/api/admin/videos')).toBe(false);
		expect(mayUseAdminApi({}, 'GET', '/api/admin/videos')).toBe(false);
	});
});
