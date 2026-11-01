<script lang="ts">
	import ArrowUpRight from '../ui/ArrowUpRight.svelte';
	import {
		SERVICES_CARDS,
		SERVICES_DESCRIPTION,
		SERVICES_HEADING,
		SERVICES_LAYOUT,
	} from '../../lib/services/content';
	import { SITE_CONTAINER } from '../../lib/ui/classes';

	let trackEl: HTMLDivElement | undefined = $state();

	function scrollByCard(direction: -1 | 1) {
		if (!trackEl) return;
		const card = trackEl.querySelector<HTMLElement>('[data-service-card]');
		const styles = getComputedStyle(trackEl);
		const gap = Number.parseFloat(styles.columnGap || styles.gap || '20') || 20;
		const step = card ? card.offsetWidth + gap : 300;
		trackEl.scrollBy({ left: direction * step, behavior: 'smooth' });
	}
</script>

<section
	id={SERVICES_LAYOUT.sectionId}
	aria-labelledby={SERVICES_LAYOUT.headingId}
	class="w-full bg-surface py-[clamp(2.5rem,6vw,4.5rem)]"
>
	<div class={SITE_CONTAINER}>
		<div
			class="overflow-hidden rounded-[1.75rem] bg-feature px-5 py-8 text-white min-[375px]:rounded-[2rem] min-[375px]:px-6 min-[375px]:py-10 min-[768px]:px-8 min-[768px]:py-12 min-[1020px]:rounded-[2.5rem] min-[1020px]:px-10 min-[1020px]:py-14"
		>
			<div
				class="flex flex-col gap-8 min-[1020px]:flex-row min-[1020px]:items-stretch min-[1020px]:gap-10"
			>
				<!-- Left: copy + carousel controls -->
				<div
					class="flex shrink-0 flex-col justify-between gap-8 min-[1020px]:w-[min(34%,22rem)]"
				>
					<div>
						<h2
							id={SERVICES_LAYOUT.headingId}
							class="m-0 font-display text-[clamp(2.25rem,5vw,3.25rem)] font-bold leading-[1.05] tracking-[-0.03em] text-white"
						>
							{SERVICES_HEADING.line1}<br />{SERVICES_HEADING.line2}
						</h2>
						<p
							class="mt-4 mb-0 max-w-[20rem] font-body text-[clamp(1.125rem,2vw,1.375rem)] font-normal leading-relaxed text-white/90"
						>
							{SERVICES_DESCRIPTION}
						</p>
					</div>

					<div class="flex items-center gap-3" role="group" aria-label="Services carousel">
						<button
							type="button"
							class="inline-flex size-14 items-center justify-center rounded-xl border-2 border-white/80 bg-transparent text-white transition hover:bg-white/10 min-[375px]:size-16"
							aria-label="Previous services"
							onclick={() => scrollByCard(-1)}
						>
							<svg class="size-7" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
							class="inline-flex size-14 items-center justify-center rounded-xl bg-brand text-white transition hover:bg-ink-deep min-[375px]:size-16"
							aria-label="Next services"
							onclick={() => scrollByCard(1)}
						>
							<svg class="size-7" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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

				<!-- Right: horizontal cards -->
				<div class="min-w-0 flex-1 overflow-hidden">
					<div
						bind:this={trackEl}
						class="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
					>
						{#each SERVICES_CARDS as card (card.id)}
							<article
								data-service-card
								class="w-[min(85vw,22rem)] shrink-0 snap-start overflow-hidden rounded-[1.35rem] bg-white min-[375px]:w-[24rem] min-[768px]:w-[26rem] min-[1020px]:w-[28rem]"
							>
								<a href={card.href} class="group flex h-full flex-col no-underline">
									<figure class="relative m-0 aspect-[5/4] overflow-hidden min-[768px]:aspect-[4/3]">
										<img
											src={card.image.src}
											alt={card.image.alt}
											width={card.image.width}
											height={card.image.height}
											class="h-full w-full object-cover object-center transition duration-300 group-hover:scale-[1.03]"
											loading="lazy"
											decoding="async"
										/>
									</figure>

									<div
										class="flex items-center justify-between gap-3 bg-surface px-4 py-3.5 min-[375px]:px-5 min-[375px]:py-4"
									>
										<span
											class="min-w-0 font-body text-[15px] font-normal leading-normal tracking-normal text-ink min-[375px]:text-[16px]"
										>
											{card.title}
										</span>
										<span
											class="inline-flex size-9 shrink-0 items-center justify-center rounded-[0.7rem] bg-brand text-white transition group-hover:bg-ink-deep min-[375px]:size-10 min-[375px]:rounded-xl"
											aria-hidden="true"
										>
											<ArrowUpRight class="size-3.5 min-[375px]:size-4" />
										</span>
									</div>
								</a>
							</article>
						{/each}
					</div>
				</div>
			</div>
		</div>
	</div>
</section>
