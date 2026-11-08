/**
 * Progressive-enhancement carousel for horizontally scrolling card tracks.
 *
 * Markup contract (inside any element carrying `data-carousel`):
 *   [data-carousel-track]  scroll container
 *   [data-carousel-card]   a card, used to measure the scroll step
 *   [data-carousel-prev] / [data-carousel-next]  buttons
 */
const DEFAULT_STEP = 320;
const DEFAULT_GAP = 20;

export function scrollStep(track: HTMLElement): number {
	const card = track.querySelector<HTMLElement>('[data-carousel-card]');
	const styles = getComputedStyle(track);
	const gap = Number.parseFloat(styles.columnGap || styles.gap) || DEFAULT_GAP;
	return card ? card.offsetWidth + gap : DEFAULT_STEP;
}

function bindCarousel(root: HTMLElement): void {
	if (root.dataset.bound === '1') return;
	const track = root.querySelector<HTMLElement>('[data-carousel-track]');
	const prev = root.querySelector<HTMLButtonElement>('[data-carousel-prev]');
	const next = root.querySelector<HTMLButtonElement>('[data-carousel-next]');
	if (!track || !prev || !next) return;

	const scroll = (direction: -1 | 1) =>
		track.scrollBy({ left: direction * scrollStep(track), behavior: 'smooth' });
	prev.addEventListener('click', () => scroll(-1));
	next.addEventListener('click', () => scroll(1));
	root.dataset.bound = '1';
}

export function initCarousels(): void {
	document.querySelectorAll<HTMLElement>('[data-carousel]').forEach(bindCarousel);
}

/** Binds on first load and after each client-side navigation (ClientRouter). */
export function mountCarousels(): void {
	initCarousels();
	document.addEventListener('astro:page-load', initCarousels);
}
