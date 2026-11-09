import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { BOOK_APPOINTMENT_SCHEDULE } from '../../lib/book-appointment/content';
import BookAppointmentPage from './BookAppointmentPage.astro';

let html = '';

beforeAll(async () => {
	const container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
	html = await container.renderToString(BookAppointmentPage);
});

/** Returns the opening tag of the first element carrying the given attribute. */
function openingTag(source: string, attribute: string): string {
	const match = source.match(new RegExp(`<[a-z0-9]+[^>]*${attribute}[^>]*>`, 'i'));
	if (!match) throw new Error(`missing ${attribute}`);
	return match[0];
}

describe('Schedule panel (Figma)', () => {
	test('content has the "Timing for Appointments" heading', () => {
		expect(BOOK_APPOINTMENT_SCHEDULE.heading).toBe('Timing for Appointments');
	});

	test('the panel is labelled by a centred, mint, semibold heading', () => {
		const heading = openingTag(html, 'data-schedule-heading');
		expect(heading).toContain('text-center');
		expect(heading).toContain('text-surface');
		expect(heading).toContain('font-semibold');
		expect(html).toContain(BOOK_APPOINTMENT_SCHEDULE.heading);
		const id = heading.match(/id="([^"]+)"/)![1];
		expect(openingTag(html, 'data-schedule-panel')).toContain(`aria-labelledby="${id}"`);
	});

	test('the panel has the roomier Figma padding', () => {
		expect(openingTag(html, 'data-schedule-panel')).toContain('laptop:p-10');
	});
});

describe('Schedule table (Figma)', () => {
	const rows = () => html.match(/<tr[^>]*data-schedule-row[^>]*>/g) ?? [];

	test('header and rows are soft mint bars, not pure white', () => {
		expect(rows()).toHaveLength(BOOK_APPOINTMENT_SCHEDULE.rows.length + 1);
		for (const row of rows()) {
			expect(row).toContain('bg-surface');
			expect(row).not.toContain('bg-white');
		}
	});

	test('bars have small rounded corners at both ends', () => {
		const cells = html.match(/<t[dh][^>]*data-schedule-cell[^>]*>/g) ?? [];
		expect(cells.length).toBe((BOOK_APPOINTMENT_SCHEDULE.rows.length + 1) * 3);
		const firsts = cells.filter((_, i) => i % 3 === 0);
		const lasts = cells.filter((_, i) => i % 3 === 2);
		for (const cell of firsts) expect(cell).toContain('rounded-l-xl');
		for (const cell of lasts) expect(cell).toContain('rounded-r-xl');
	});

	test('the Timing column is right-aligned in the header and every row', () => {
		const cells = html.match(/<t[dh][^>]*data-schedule-cell[^>]*>/g) ?? [];
		for (const cell of cells.filter((_, i) => i % 3 === 2)) expect(cell).toContain('text-right');
		for (const cell of cells.filter((_, i) => i % 3 !== 2)) expect(cell).not.toContain('text-right');
	});

	test('header labels are semibold, row text is regular', () => {
		for (const th of html.match(/<th[^>]*data-schedule-cell[^>]*>/g) ?? []) {
			expect(th).toContain('font-semibold');
			expect(th).not.toContain('font-bold');
		}
		for (const td of html.match(/<td[^>]*data-schedule-cell[^>]*>/g) ?? []) expect(td).toContain('font-normal');
	});

	test('every schedule value is still shown', () => {
		for (const header of BOOK_APPOINTMENT_SCHEDULE.headers) expect(html).toContain(header);
		for (const row of BOOK_APPOINTMENT_SCHEDULE.rows) {
			expect(html).toContain(row.week);
			expect(html).toContain(row.place);
			expect(html).toContain(row.timing);
		}
	});
});
