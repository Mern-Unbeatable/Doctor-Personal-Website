import { describe, expect, test } from 'vitest';
import {
	TERMS_LAYOUT,
	TERMS_PAGE_PATH,
	TERMS_PAGE_TITLE,
	TERMS_SECTIONS,
} from './content';

describe('terms content', () => {
	test('exposes Terms & Conditions page path and title', () => {
		expect(TERMS_PAGE_PATH).toBe('/terms');
		expect(TERMS_PAGE_TITLE).toBe('Terms & Conditions');
		expect(TERMS_LAYOUT.sectionId).toBe('terms');
	});

	test('defines Figma sections in order', () => {
		expect(TERMS_SECTIONS.map((section) => section.heading ?? 'intro')).toEqual([
			'intro',
			'Acceptance of Terms',
			'Use of Website',
			'User Responsibilities',
			'Medical Disclaimer',
			'Appointments',
			'Privacy & Data Protection',
			'Intellectual Property',
			'Limitation of Liability',
			'Changes to Terms',
			'Final Note',
		]);
		expect(TERMS_SECTIONS[0]?.blocks[0]).toMatchObject({ type: 'paragraph' });
		expect(TERMS_SECTIONS[2]?.blocks[0]).toMatchObject({ type: 'list' });
	});
});
