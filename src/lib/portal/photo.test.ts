import { describe, expect, it } from 'vitest';
import { MAX_PHOTO_BYTES, clearPhoto, loadPhoto, photoKey, photoProblem, savePhoto } from './photo';

const memory = () => {
	const items = new Map<string, string>();
	return { getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => void items.set(k, v), removeItem: (k: string) => void items.delete(k) };
};

describe('profile photo', () => {
	it('accepts JPG, PNG and WebP up to 5 MB', () => {
		for (const type of ['image/jpeg', 'image/png', 'image/webp']) expect(photoProblem({ type, size: 1000 })).toBeNull();
		expect(photoProblem({ type: 'image/png', size: MAX_PHOTO_BYTES })).toBeNull();
	});

	it('refuses other kinds and too-big files', () => {
		expect(photoProblem({ type: 'application/pdf', size: 10 })).toBe('type');
		expect(photoProblem({ type: 'image/gif', size: 10 })).toBe('type');
		expect(photoProblem({ type: 'image/png', size: MAX_PHOTO_BYTES + 1 })).toBe('size');
	});

	it('keeps one picture per phone number, and removes it', () => {
		const store = memory();
		expect(loadPhoto(store, '+880')).toBeNull();
		expect(savePhoto(store, '+880', 'data:a')).toBe(true);
		savePhoto(store, '+881', 'data:b');
		expect(loadPhoto(store, '+880')).toBe('data:a');
		expect(photoKey('+880')).not.toBe(photoKey('+881'));
		clearPhoto(store, '+880');
		expect(loadPhoto(store, '+880')).toBeNull();
		expect(loadPhoto(store, '+881')).toBe('data:b');
	});

	it('does not crash when the browser refuses to store it', () => {
		const fail = () => {
			throw new Error('refused');
		};
		const broken = { getItem: fail, setItem: fail, removeItem: fail };
		expect(loadPhoto(broken, 'x')).toBeNull();
		expect(savePhoto(broken, 'x', 'd')).toBe(false);
		expect(() => clearPhoto(broken, 'x')).not.toThrow();
	});
});
