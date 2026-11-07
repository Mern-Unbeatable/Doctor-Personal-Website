import { describe, expect, test } from 'vitest';
import { NOT_FOUND_BODY, NOT_FOUND_CODE, NOT_FOUND_CTA, NOT_FOUND_TITLE } from './content';

describe('not-found content', () => {
	test('exposes Figma 404 copy and home CTA', () => {
		expect(NOT_FOUND_CODE).toBe('404');
		expect(NOT_FOUND_TITLE).toBe('Oops! Page not found');
		expect(NOT_FOUND_BODY).toContain('Head back to the homepage');
		expect(NOT_FOUND_CTA.label).toBe('Back To Home');
		expect(NOT_FOUND_CTA.href).toBe('/');
	});
});
