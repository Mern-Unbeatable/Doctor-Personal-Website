/**
 * Progressive-enhancement carousel for horizontally scrolling card tracks.
 *
 * Markup contract (inside any element carrying `data-carousel`):
 *   [data-carousel-track]  scroll container
 *   [data-carousel-card]   a card, used to measure the scroll step
 *   [data-carousel-prev] / [data-carousel-next]  buttons
 *
 * A carousel that also carries `data-carousel-edges` switches its arrows off at the start and at the end of the track.
 * One that carries `data-carousel-loop` never stops: "next" at the last card goes back to the first, and "previous" at
 * the first goes to the last.
 */
const DEFAULT_STEP = 320;
const DEFAULT_GAP = 20;
/** Scroll positions are fractions on some screens, so a pixel either way is not an edge. */
const EDGE_TOLERANCE = 1;

export interface ScrollMeasure {
	scrollLeft: number;
	clientWidth: number;
	scrollWidth: number;
}

/** Whether the track is at its start and at its end (a track that fits is both). */
export const edgeState = ({ scrollLeft, clientWidth, scrollWidth }: ScrollMeasure): { atStart: boolean; atEnd: boolean } => ({
	atStart: scrollLeft <= EDGE_TOLERANCE,
	atEnd: scrollLeft + clientWidth >= scrollWidth - EDGE_TOLERANCE,
});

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

	const loop = root.hasAttribute('data-carousel-loop');
	const scroll = (direction: -1 | 1) => {
		if (loop) {
			const { atStart, atEnd } = edgeState(track);
			if (direction === 1 && atEnd) return track.scrollTo({ left: 0, behavior: 'smooth' });
			if (direction === -1 && atStart) return track.scrollTo({ left: track.scrollWidth, behavior: 'smooth' });
		}
		track.scrollBy({ left: direction * scrollStep(track), behavior: 'smooth' });
	};
	prev.addEventListener('click', () => scroll(-1));
	next.addEventListener('click', () => scroll(1));
	if (root.hasAttribute('data-carousel-edges')) {
		const update = () => {
			const { atStart, atEnd } = edgeState(track);
			prev.disabled = atStart;
			next.disabled = atEnd;
		};
		track.addEventListener('scroll', update, { passive: true });
		window.addEventListener('resize', update);
		update();
	}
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
