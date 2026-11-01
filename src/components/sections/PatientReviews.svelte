<script lang="ts">
	import { Star } from '@lucide/svelte';
	import {
		PATIENT_REVIEWS,
		REVIEWS_HEADING,
		REVIEWS_LAYOUT,
	} from '../../lib/reviews/content';
	import { SITE_CONTAINER } from '../../lib/ui/classes';

	let trackEl: HTMLDivElement | undefined = $state();

	function scrollByCard(direction: -1 | 1) {
		if (!trackEl) return;
		const card = trackEl.querySelector<HTMLElement>('[data-review-card]');
		const styles = getComputedStyle(trackEl);
		const gap = Number.parseFloat(styles.columnGap || styles.gap || '20') || 20;
		const step = card ? card.offsetWidth + gap : 320;
		trackEl.scrollBy({ left: direction * step, behavior: 'smooth' });
	}
</script>

<section
	id={REVIEWS_LAYOUT.sectionId}
	aria-labelledby={REVIEWS_LAYOUT.headingId}
	class="w-full bg-surface py-[clamp(2.5rem,6vw,4.5rem)]"
>
	<div class={SITE_CONTAINER}>
		<div
			class="relative overflow-hidden rounded-[1.75rem] bg-feature px-5 py-8 text-white min-[375px]:rounded-[2rem] min-[375px]:px-6 min-[375px]:py-10 min-[768px]:px-8 min-[768px]:py-12 min-[1020px]:rounded-[2.5rem] min-[1020px]:px-10 min-[1020px]:py-14"
		>
			<!-- ECG / heartbeat decoration (Figma) -->
			<svg
				class="pointer-events-none absolute -left-2 top-[42%] z-0 h-[min(58%,15rem)] w-[min(78%,42rem)] -translate-y-1/2 text-white/30 min-[768px]:top-1/2 min-[768px]:w-[58%]"
				viewBox="0 0 720 180"
				fill="none"
				aria-hidden="true"
				preserveAspectRatio="none"
			>
				<path
					d="M0 95 H95 L112 95 L128 78 L142 112 L158 40 L178 150 L198 95 H268 L286 95 L302 72 L318 118 L338 28 L360 155 L382 95 H455 L472 95 L488 70 L504 120 L524 38 L546 148 L568 95 H720"
					stroke="currentColor"
					stroke-width="2.5"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			</svg>

			<div
				class="relative z-10 flex flex-col gap-8 min-[1020px]:flex-row min-[1020px]:items-stretch min-[1020px]:gap-10"
			>
				<div
					class="flex shrink-0 flex-col justify-between gap-8 min-[1020px]:w-[min(32%,18rem)]"
				>
					<h2
						id={REVIEWS_LAYOUT.headingId}
						class="m-0 font-display text-[clamp(2.25rem,5vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.03em] text-white"
					>
						{REVIEWS_HEADING.line1}<br />{REVIEWS_HEADING.line2}
					</h2>

					<div class="flex items-center gap-3" role="group" aria-label="Patient reviews carousel">
						<button
							type="button"
							class="inline-flex size-12 items-center justify-center rounded-xl border-2 border-white/85 bg-transparent text-white transition hover:bg-white/10 min-[375px]:size-14"
							aria-label="Previous review"
							onclick={() => scrollByCard(-1)}
						>
							<svg class="size-6" viewBox="0 0 24 24" fill="none" aria-hidden="true">
								<path
									d="M15 6 9 12l6 6"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
								/>
							</svg>
						</button>
						<button
							type="button"
							class="inline-flex size-12 items-center justify-center rounded-xl bg-brand text-white transition hover:bg-ink-deep min-[375px]:size-14"
							aria-label="Next review"
							onclick={() => scrollByCard(1)}
						>
							<svg class="size-6" viewBox="0 0 24 24" fill="none" aria-hidden="true">
								<path
									d="m9 6 6 6-6 6"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
								/>
							</svg>
						</button>
					</div>
				</div>

				<div class="min-w-0 flex-1 overflow-hidden">
					<div
						bind:this={trackEl}
						class="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
					>
						{#each PATIENT_REVIEWS as review (review.id)}
							<article
								data-review-card
								class="flex w-[min(88vw,22rem)] shrink-0 snap-start flex-col justify-between rounded-[1.35rem] bg-surface p-6 text-ink min-[375px]:w-[24rem] min-[375px]:rounded-[1.5rem] min-[375px]:p-7 min-[768px]:w-[26rem] min-[1020px]:w-[28rem]"
							>
								<p
									class="m-0 font-body text-[clamp(1.05rem,2vw,1.25rem)] font-normal leading-relaxed text-ink"
								>
									“{review.quote}”
								</p>

								<div class="mt-8 flex items-end justify-between gap-4">
									<div>
										<p class="m-0 font-display text-[1.05rem] font-bold leading-snug text-ink">
											{review.name}
										</p>
										<p class="mt-1 mb-0 font-body text-[0.9rem] font-normal text-muted">
											{review.role}
										</p>
									</div>
									<div class="inline-flex items-center gap-1.5 text-brand">
										<Star class="size-5 fill-brand" strokeWidth={0} aria-hidden="true" />
										<span class="font-display text-[1.05rem] font-bold leading-none">
											{review.rating}
										</span>
									</div>
								</div>
							</article>
						{/each}
					</div>
				</div>
			</div>
		</div>
	</div>
</section>
