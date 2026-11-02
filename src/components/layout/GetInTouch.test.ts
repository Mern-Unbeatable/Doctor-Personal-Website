import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
	GET_IN_TOUCH_FORM,
	GET_IN_TOUCH_HEADING,
	GET_IN_TOUCH_LAYOUT,
} from '../../lib/get-in-touch/content';
import { SITE_CONTAINER } from '../../lib/ui/classes';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'GetInTouch.astro'), 'utf8');

describe('GetInTouch shared layout component', () => {
	test('is Astro + Tailwind with SITE_CONTAINER and optional props', () => {
		expect(source).toContain('SITE_CONTAINER');
		expect(SITE_CONTAINER).toContain('max-w-[90rem]');
		expect(source).toContain('interface Props');
		expect(source).not.toContain('<style');
		expect(source).not.toContain('client:load');
	});

	test('renders appointment strip with phone field and Send', () => {
		expect(source).toContain('headingLine1');
		expect(source).toContain('GET_IN_TOUCH_HEADING');
		expect(source).toContain('GET_IN_TOUCH_FORM');
		expect(source).toContain('#C0D4D6');
		expect(source).toContain('#E2F0F0');
		expect(source).toContain('type="tel"');
		expect(GET_IN_TOUCH_HEADING.line1).toBe('Get in touch with me');
		expect(GET_IN_TOUCH_FORM.submitLabel).toBe('Send');
		expect(GET_IN_TOUCH_LAYOUT.sectionId).toBe('get-in-touch');
	});
});
