<script lang="ts">
	import ArrowUpRight from '../ui/ArrowUpRight.svelte';
	import {
		EXPERTISE_CARDS,
		EXPERTISE_CTA,
		EXPERTISE_HEADING,
		EXPERTISE_LAYOUT,
	} from '../../lib/expertise/content';
	import { SITE_CONTAINER } from '../../lib/ui/classes';
</script>

<section
	id={EXPERTISE_LAYOUT.sectionId}
	aria-labelledby={EXPERTISE_LAYOUT.headingId}
	class="flex h-screen min-h-screen w-full flex-col justify-center bg-surface"
>
	<div class="{SITE_CONTAINER} w-full py-[clamp(2rem,4vh,3rem)]">
		<header
			class="mb-10 flex flex-wrap items-end justify-between gap-4 min-[768px]:mb-12 min-[1020px]:mb-14"
		>
			<h2
				id={EXPERTISE_LAYOUT.headingId}
				class="m-0 font-display text-[clamp(2rem,4.2vw,3.25rem)] font-bold leading-none tracking-[-0.03em] text-ink"
			>
				{EXPERTISE_HEADING}
			</h2>

			<!-- Figma CTA: slate bar + inset dark arrow square -->
			<a
				href={EXPERTISE_CTA.href}
				class="inline-flex items-center gap-4 rounded-2xl bg-feature py-3 pl-5 pr-2 no-underline transition hover:brightness-95 min-[375px]:gap-5 min-[375px]:rounded-[1.15rem] min-[375px]:py-3.5 min-[375px]:pl-6 min-[375px]:pr-2.5"
			>
				<span class="font-body text-[14px] font-normal leading-normal tracking-normal text-white">
					{EXPERTISE_CTA.label}
				</span>
				<span
					class="inline-flex size-9 items-center justify-center rounded-[0.7rem] bg-brand text-white min-[375px]:size-10 min-[375px]:rounded-xl"
					aria-hidden="true"
				>
					<ArrowUpRight class="size-3.5 min-[375px]:size-4" />
				</span>
			</a>
		</header>

		<ul
			class="m-0 grid list-none grid-cols-1 gap-4 p-0 min-[768px]:grid-cols-2 min-[768px]:gap-5 min-[1020px]:grid-cols-3 min-[1020px]:gap-6"
		>
			{#each EXPERTISE_CARDS as card (card.id)}
				<li>
					<a
						href={card.href}
						class="group flex flex-col overflow-hidden rounded-[1.25rem] no-underline shadow-none min-[375px]:rounded-3xl"
					>
						<figure
							class="relative m-0 h-[min(46vh,22rem)] w-full overflow-hidden min-[768px]:h-[min(50vh,24rem)] min-[1020px]:h-[min(54vh,27rem)]"
						>
							<img
								src={card.image.src}
								alt={card.image.alt}
								width={card.image.width}
								height={card.image.height}
								class="h-full w-full object-cover object-center transition duration-300 ease-out group-hover:scale-[1.025]"
								loading="lazy"
								decoding="async"
							/>
						</figure>

						<!-- Figma label bar: white medium text + inset arrow square -->
						<div
							class="flex items-center justify-between gap-3 overflow-visible bg-feature py-3.5 pl-5 pr-2 min-[375px]:gap-4 min-[375px]:py-4 min-[375px]:pl-6 min-[375px]:pr-2.5"
						>
							<span
								class="min-w-0 font-body text-[19px] font-normal leading-normal tracking-normal text-white min-[375px]:text-[20px] min-[1020px]:text-[21px]"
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
				</li>
			{/each}
		</ul>
	</div>
</section>
