import { describe, expect, test } from 'vitest';
import { addResponsiveImages, srcsetFor, type ResponsiveManifest } from './responsive-images';

const manifest: ResponsiveManifest = {
	about: { width: 1600, sizes: [480, 800, 1200] },
	doctor: { width: 1344, sizes: [480, 800] },
};

describe('smaller copies of the photos', () => {
	test('the choices are the smaller copies and, last, the original file', () => {
		expect(srcsetFor('about', manifest.about!)).toBe('/assets/_r/about-480.webp 480w, /assets/_r/about-800.webp 800w, /assets/_r/about-1200.webp 1200w, /assets/about.webp 1600w');
	});

	test('a lazy image gets srcset and sizes="auto"; its src is not changed', () => {
		const html = '<img src="/assets/about.webp" alt="Dr" width="1600" height="1195" loading="lazy" decoding="async" class="w-full">';
		const out = addResponsiveImages(html, manifest);
		expect(out).toContain('src="/assets/about.webp"');
		expect(out).toContain('srcset="/assets/_r/about-480.webp 480w');
		expect(out).toContain('sizes="auto, 100vw"');
		expect(out).toContain('alt="Dr" width="1600" height="1195" loading="lazy"');
	});

	test('an image that is not lazy gets sizes of 100vw', () => {
		const out = addResponsiveImages('<img src="/assets/doctor.webp" alt="" loading="eager" fetchpriority="high">', manifest);
		expect(out).toContain('sizes="100vw"');
		expect(out).toContain('/assets/_r/doctor-800.webp 800w, /assets/doctor.webp 1344w');
	});

	test('an image that already has a srcset, a photo without copies and a photo from somewhere else are left alone', () => {
		for (const tag of ['<img src="/assets/about.webp" srcset="/x.webp 1x">', '<img src="/assets/icon-shopping-bag.webp" alt="">', '<img src="https://example.com/assets/about.webp">', '<img src="/assets/uploads/about.webp">', '<img src="/assets/about.png">']) {
			expect(addResponsiveImages(tag, manifest)).toBe(tag);
		}
	});

	test('the preload of an image asks for the same choice', () => {
		const out = addResponsiveImages('<link rel="preload" as="image" href="/assets/doctor.webp" fetchpriority="high">', manifest);
		expect(out).toContain('href="/assets/doctor.webp"');
		expect(out).toContain('imagesrcset="/assets/_r/doctor-480.webp 480w, /assets/_r/doctor-800.webp 800w, /assets/doctor.webp 1344w"');
		expect(out).toContain('imagesizes="100vw"');
	});

	test('other links and the rest of the page are not touched; without a manifest nothing changes', () => {
		const html = '<html><link rel="stylesheet" href="/assets/about.webp"><p>about</p></html>';
		expect(addResponsiveImages(html, manifest)).toBe(html);
		const image = '<img src="/assets/about.webp" loading="lazy">';
		expect(addResponsiveImages(image, {})).toBe(image);
	});
});
