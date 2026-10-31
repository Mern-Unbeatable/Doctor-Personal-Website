<script lang="ts">
	import WhyChooseIcon from '../ui/WhyChooseIcon.svelte';
	import {
		WHY_CHOOSE_CAPTION,
		WHY_CHOOSE_FEATURES,
		WHY_CHOOSE_HEADING,
		WHY_CHOOSE_LAYOUT,
	} from '../../lib/why-choose/content';
	import { SITE_CONTAINER } from '../../lib/ui/classes';
</script>

<section
	id={WHY_CHOOSE_LAYOUT.sectionId}
	aria-labelledby={WHY_CHOOSE_LAYOUT.headingId}
	class="w-full bg-surface"
>
	<div class="{SITE_CONTAINER} py-[clamp(3.5rem,8vw,6rem)]">
		<header
			class="mb-8 flex flex-col gap-4 min-[768px]:mb-10 min-[768px]:flex-row min-[768px]:items-start min-[768px]:justify-between min-[768px]:gap-10 min-[1020px]:mb-12"
		>
			<h2
				id={WHY_CHOOSE_LAYOUT.headingId}
				class="m-0 max-w-[14ch] font-display text-[clamp(2.25rem,5vw,3.5rem)] font-bold leading-[1.05] tracking-[-0.03em] text-ink"
			>
				{WHY_CHOOSE_HEADING}
			</h2>
			<p
				class="m-0 font-body text-[clamp(1rem,1.8vw,1.125rem)] font-bold leading-snug text-ink min-[768px]:ml-auto min-[768px]:pt-2 min-[768px]:text-left"
			>
				<strong class="font-bold"
					>{WHY_CHOOSE_CAPTION.line1}<br />{WHY_CHOOSE_CAPTION.line2}</strong
				>
			</p>
		</header>

		<ul
			class="m-0 grid list-none grid-cols-1 gap-3.5 p-0 min-[375px]:gap-4 min-[768px]:grid-cols-2 min-[1020px]:grid-cols-4 min-[1020px]:gap-[1.125rem]"
		>
			{#each WHY_CHOOSE_FEATURES as feature (feature.id)}
				<li
					class="flex min-h-0 flex-col rounded-[1.5rem] bg-feature p-6 text-white min-[375px]:rounded-[1.75rem] min-[375px]:p-7 min-[1020px]:p-8"
				>
					<span
						class="mb-6 inline-flex size-11 shrink-0 items-center justify-center rounded-[0.65rem] bg-white text-feature min-[375px]:mb-7 min-[375px]:size-12 min-[375px]:rounded-[0.75rem]"
						aria-hidden="true"
					>
						<WhyChooseIcon name={feature.icon} class="size-[1.35rem] min-[375px]:size-6" />
					</span>

					<h3
						class="m-0 font-display text-[clamp(1.125rem,1.9vw,1.3125rem)] font-semibold leading-snug tracking-[-0.02em] text-white"
					>
						{feature.title}
					</h3>

					<p
						class="mt-3.5 mb-0 font-body text-[clamp(0.875rem,1.35vw,0.9375rem)] font-normal leading-[1.5] text-white/90"
					>
						{feature.body}
					</p>
				</li>
			{/each}
		</ul>
	</div>
</section>
