/** Pagination maths for the dashboard lists (pure functions, so they are easy to test). */

/** Cards per page: two rows of three on a desktop, three of two on a tablet. */
export const PAGE_SIZE = 6;

export function pageCount(total: number, size = PAGE_SIZE): number {
	return Math.max(1, Math.ceil(total / size));
}

export function clampPage(page: number, pages: number): number {
	if (!Number.isFinite(page)) return 1;
	return Math.min(Math.max(1, Math.trunc(page)), pages);
}

/** The "Showing from-to of total" numbers for a page. An empty list is 0-0 of 0. */
export function pageRange(page: number, total: number, size = PAGE_SIZE): { from: number; to: number; total: number } {
	if (total === 0) return { from: 0, to: 0, total: 0 };
	const from = (page - 1) * size + 1;
	return { from, to: Math.min(total, page * size), total };
}

/**
 * The page buttons to draw: every page when there are few, otherwise the first, the last and the
 * current page with its neighbours, with "gap" standing in for the pages left out.
 */
export function pageItems(current: number, pages: number): (number | 'gap')[] {
	if (pages <= 7) return Array.from({ length: pages }, (_, index) => index + 1);
	const wanted = new Set([1, pages, current - 1, current, current + 1]);
	const numbers = [...wanted].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
	const items: (number | 'gap')[] = [];
	numbers.forEach((n, index) => {
		const previous = numbers[index - 1];
		if (previous !== undefined && n - previous > 1) items.push('gap');
		items.push(n);
	});
	return items;
}
