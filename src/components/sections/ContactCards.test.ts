import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { CONTACT_PAGE_CARDS, CONTACT_PAGE_LAYOUT } from '../../lib/contact-page/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'ContactCards.astro'), 'utf8');

describe('ContactCards', () => {
	test('renders Figma contact cards grid from content', () => {
		expect(source).toContain('CONTACT_PAGE_CARDS');
		expect(source).toContain('id={CONTACT_PAGE_LAYOUT.cardsSectionId}');
		expect(source).toContain('bg-feature');
		expect(source).toContain('icon-stethoscope-heartbeat.webp');
		expect(source).toContain('min-[768px]:grid-cols-3');
		expect(CONTACT_PAGE_LAYOUT.cardsSectionId).toBe('contact-cards');
		expect(CONTACT_PAGE_CARDS).toHaveLength(3);
	});
});
