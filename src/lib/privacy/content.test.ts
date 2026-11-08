import { describe, expect, test } from 'vitest';
import {
	PRIVACY_INTRO,
	PRIVACY_LAYOUT,
	PRIVACY_PAGE_PATH,
	PRIVACY_PAGE_TITLE,
	PRIVACY_SECTIONS,
} from './content';

describe('privacy content', () => {
	test('exposes Privacy Policy page path and title', () => {
		expect(PRIVACY_PAGE_PATH).toBe('/privacy');
		expect(PRIVACY_PAGE_TITLE).toBe('Privacy Policy');
		expect(PRIVACY_INTRO.length).toBeGreaterThan(40);
		expect(PRIVACY_LAYOUT.sectionId).toBe('privacy');
	});

	test('defines Figma sections in order', () => {
		expect(PRIVACY_SECTIONS.map((section) => section.heading)).toEqual([
			'Information We Collect',
			'How We Use Your Information',
			'How We Share Your Information',
			'Your Privacy Rights',
			'Data Retention',
			'Cookies & Usage Data',
			'Data Protection & Security',
			"Children's Privacy",
			'Third-Party Links',
			'Related Policies',
		]);
		expect(PRIVACY_SECTIONS[0]?.kind).toBe('named-list');
		expect(PRIVACY_SECTIONS[1]?.kind).toBe('numbered-list');
	});
});
