import { describe, expect, test } from 'vitest';
import { MAX_PICTURE_BYTES, fitWithin, pictureProblem, renamedAs } from './resize';

describe('making a picture smaller', () => {
	test('a wide picture is cut to 2000 pixels, in the same shape', () => {
		expect(fitWithin(4000, 3000)).toEqual({ width: 2000, height: 1500 });
		expect(fitWithin(6000, 1)).toEqual({ width: 2000, height: 1 });
	});

	test('a picture that is not wider than 2000 pixels keeps its size', () => {
		expect(fitWithin(2000, 3000)).toEqual({ width: 2000, height: 3000 });
		expect(fitWithin(640, 480)).toEqual({ width: 640, height: 480 });
	});

	test('the name gets the new ending', () => {
		expect(renamedAs('clinic front.PNG', 'webp')).toBe('clinic front.webp');
		expect(renamedAs('photo.final.jpg', 'webp')).toBe('photo.final.webp');
		expect(renamedAs('noext', 'webp')).toBe('noext.webp');
		expect(renamedAs('.png', 'webp')).toBe('picture.webp');
	});

	test('only JPG, PNG and WebP up to 12 MB are accepted', () => {
		expect(pictureProblem({ type: 'image/png', size: 1000 })).toBeNull();
		expect(pictureProblem({ type: 'image/gif', size: 1000 })).toBe('type');
		expect(pictureProblem({ type: 'application/pdf', size: 1000 })).toBe('type');
		expect(pictureProblem({ type: 'image/jpeg', size: MAX_PICTURE_BYTES + 1 })).toBe('size');
	});
});
