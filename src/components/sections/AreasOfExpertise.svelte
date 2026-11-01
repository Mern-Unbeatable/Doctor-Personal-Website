<script lang="ts">
	import ArrowUpRight from '../ui/ArrowUpRight.svelte';
	import ButtonLink from '../ui/ButtonLink.svelte';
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
			<ButtonLink
				href={EXPERTISE_CTA.href}
				label={EXPERTISE_CTA.label}
				variant="solid"
				class="mt-1"
			/>
		</header>

		<ul
			class="m-0 grid list-none grid-cols-1 gap-4 p-0 min-[768px]:grid-cols-2 min-[768px]:gap-5 min-[1020px]:grid-cols-3 min-[1020px]:gap-6"
		>
			{#each EXPERTISE_CARDS as card (card.id)}
				<li>
					<a
						href={card.href}
						class="group flex flex-col overflow-hidden rounded-[1.25rem] bg-feature no-underline shadow-none min-[375px]:rounded-3xl"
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

						<div
							class="flex shrink-0 items-center justify-between gap-3 bg-feature px-4 py-3.5 min-[375px]:gap-4 min-[375px]:px-5 min-[375px]:py-4"
						>
							<span
								class="min-w-0 font-display text-[clamp(0.95rem,1.45vw,1.125rem)] font-semibold leading-snug tracking-[-0.01em] text-white"
							>
								{card.title}
							</span>
							<span
								class="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white transition group-hover:bg-ink-deep min-[375px]:size-10 min-[375px]:rounded-[0.65rem]"
								aria-hidden="true"
							>
								<ArrowUpRight class="size-4 min-[375px]:size-4.5" />
							</span>
						</div>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</section>
