import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { BOOK_APPOINTMENT_PAGE_PATH, BOOK_APPOINTMENT_TITLE } from '../../lib/book-appointment/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'BookAppointmentPage.astro'), 'utf8');

describe('BookAppointmentPage', () => {
	test('renders mist title, timing table, and booking form', () => {
		expect(source).toContain('#B5C9CC');
		expect(source).toContain('BOOK_APPOINTMENT_TITLE');
		expect(source).toContain('BOOK_APPOINTMENT_SCHEDULE');
		expect(source).toContain('BookAppointmentForm');
		expect(BOOK_APPOINTMENT_TITLE).toBe('Schedule a check-up');
		expect(BOOK_APPOINTMENT_PAGE_PATH).toBe('/book-appointment');
	});
});
