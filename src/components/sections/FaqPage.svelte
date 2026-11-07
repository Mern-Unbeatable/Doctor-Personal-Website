<script lang="ts">
	import { ChevronDown } from '@lucide/svelte';
	import {
		FAQ_LAYOUT,
		FAQ_PAGE_ITEMS,
		FAQ_PAGE_TITLE,
	} from '../../lib/faq/content';
	import { SITE_CONTAINER } from '../../lib/ui/classes';
</script>

<article
	id={FAQ_LAYOUT.pageSectionId}
	aria-labelledby={FAQ_LAYOUT.pageHeadingId}
	class="relative w-full bg-surface pb-[clamp(3rem,7vw,5rem)]"
>
	<div
		class="relative isolate overflow-hidden bg-[#B5C9CC] pt-[clamp(9rem,15vw,11rem)] pb-[clamp(7.5rem,15vw,12rem)]"
	>
		<div
			class="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_78%_70%_at_50%_42%,rgb(255_255_255/0.42)_0%,rgb(192_212_214/0.55)_45%,#C0D4D6_78%,#B5C9CC_100%)]"
			aria-hidden="true"
		></div>
		<div
			class="pointer-events-none absolute inset-[-2%] z-0 scale-105 opacity-[0.5] blur-[2.5px] bg-[repeating-linear-gradient(90deg,rgb(181_201_204/0.55)_0px,rgb(255_255_255/0.28)_10px,rgb(192_212_214/0.4)_22px,rgb(255_255_255/0.5)_26px,rgb(181_201_204/0.6)_30px,rgb(192_212_214/0.35)_48px)]"
			aria-hidden="true"
		></div>
		<div
			class="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_50%_55%_at_50%_48%,rgb(255_255_255/0.22)_0%,transparent_68%)]"
			aria-hidden="true"
		></div>
		<div
			class="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[55%] bg-[linear-gradient(to_bottom,transparent_0%,rgb(226_240_240/0.35)_40%,rgb(226_240_240/0.82)_72%,#E2F0F0_100%)]"
			aria-hidden="true"
		></div>

		<div class={`relative z-10 ${SITE_CONTAINER}`}>
			<h1
				id={FAQ_LAYOUT.pageHeadingId}
				class="m-0 max-w-[18ch] font-display text-[clamp(2rem,4.5vw,3.5rem)] font-bold leading-[1.05] tracking-[-0.03em] text-ink"
			>
				{FAQ_PAGE_TITLE}
			</h1>
		</div>
	</div>

	<div class={`${SITE_CONTAINER} pt-[clamp(1.25rem,3vw,2.25rem)]`}>
		<ul class="m-0 mx-auto flex max-w-[52rem] list-none flex-col gap-3 p-0 min-[375px]:gap-3.5 min-[768px]:gap-4">
			{#each FAQ_PAGE_ITEMS as item (item.id)}
				<li>
					<details
						id={`faq-page-item-${item.id}`}
						class="group relative overflow-hidden rounded-[1.15rem] bg-feature text-white shadow-[0_10px_24px_rgb(20_20_20/0.1)] open:shadow-[0_12px_28px_rgb(20_20_20/0.14)] min-[375px]:rounded-[1.35rem] min-[768px]:rounded-[1.5rem]"
						open
					>
						<span
							class="pointer-events-none absolute left-0 top-5 z-20 h-4 w-1.5 rounded-r-[0.2rem] bg-white min-[375px]:top-6 min-[375px]:h-[1.15rem]"
							aria-hidden="true"
						></span>

						<summary
							class="flex cursor-pointer list-none items-start justify-between gap-4 py-4 pl-5 pr-4 text-left marker:content-none [&::-webkit-details-marker]:hidden min-[375px]:py-5 min-[375px]:pl-6 min-[375px]:pr-5 min-[768px]:py-5.5 min-[768px]:pl-7"
						>
							<span
								class="min-w-0 flex-1 font-display text-[clamp(1.05rem,2vw,1.25rem)] font-bold leading-snug tracking-[-0.02em]"
							>
								{item.question}
							</span>
							<span
								class="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center text-white"
								aria-hidden="true"
							>
								<ChevronDown
									class="size-5 transition-transform duration-200 group-open:rotate-180"
									strokeWidth={2}
								/>
							</span>
						</summary>

						<p
							class="m-0 pb-4 pl-5 pr-12 font-body text-[0.9375rem] font-normal leading-relaxed text-white/90 min-[375px]:pb-5 min-[375px]:pl-6 min-[375px]:pr-14 min-[375px]:text-[1rem] min-[768px]:pl-7"
						>
							{item.answer}
						</p>
					</details>
				</li>
			{/each}
		</ul>
	</div>
</article>
