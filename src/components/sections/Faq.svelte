<script lang="ts">
	import { ChevronDown, ChevronRight } from '@lucide/svelte';
	import ArrowUpRight from '../ui/ArrowUpRight.svelte';
	import { FAQ_CTA, FAQ_HEADING, FAQ_ITEMS, FAQ_LAYOUT } from '../../lib/faq/content';
	import { SITE_CONTAINER } from '../../lib/ui/classes';
</script>

<section
	id={FAQ_LAYOUT.sectionId}
	aria-labelledby={FAQ_LAYOUT.headingId}
	class="w-full bg-surface py-[clamp(3rem,7vw,5rem)]"
>
	<div class={SITE_CONTAINER}>
		<div
			class="grid grid-cols-1 gap-10 min-[768px]:gap-12 min-[1020px]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.35fr)] min-[1020px]:items-start min-[1020px]:gap-16"
		>
			<div class="flex flex-col items-start gap-6 min-[375px]:gap-7">
				<h2
					id={FAQ_LAYOUT.headingId}
					class="m-0 max-w-[8ch] font-display text-[clamp(2.5rem,5.5vw,4rem)] font-bold leading-[0.95] tracking-[-0.03em] text-ink"
				>
					{FAQ_HEADING}
				</h2>

				<a
					href={FAQ_CTA.href}
					class="inline-flex items-center gap-3 rounded-2xl bg-feature py-3 pl-5 pr-2 no-underline transition hover:brightness-95 min-[375px]:gap-4 min-[375px]:rounded-[1.15rem] min-[375px]:py-3.5 min-[375px]:pl-6 min-[375px]:pr-2.5"
				>
					<span class="font-body text-[0.9375rem] font-medium leading-normal text-white min-[375px]:text-[1rem]">
						{FAQ_CTA.label}
					</span>
					<span
						class="inline-flex size-9 items-center justify-center rounded-[0.7rem] bg-brand text-white min-[375px]:size-10 min-[375px]:rounded-xl"
						aria-hidden="true"
					>
						<ArrowUpRight class="size-4 min-[375px]:size-5" />
					</span>
				</a>
			</div>

			<div class="relative min-w-0">
				<!-- Continuous rail — same x as card left edge / marker center -->
				<div
					class="pointer-events-none absolute bottom-3 left-2 top-3 z-0 w-px bg-ink/25"
					aria-hidden="true"
				></div>

				<ul class="relative z-10 m-0 flex list-none flex-col gap-3 p-0 min-[375px]:gap-3.5">
					{#each FAQ_ITEMS as item (item.id)}
						<li>
							<details
								id={`faq-item-${item.id}`}
								class="group relative ml-2 rounded-[1.25rem] text-ink open:bg-feature open:text-white open:shadow-[0_12px_28px_rgb(20_20_20/0.12)] min-[375px]:rounded-[1.5rem]"
							>
								<!-- Pill centered on rail / open-card left edge -->
								<span
									class="pointer-events-none absolute left-0 top-[1.15rem] z-20 h-3.5 w-1.5 -translate-x-1/2 rounded-[0.2rem] bg-ink/55 group-open:bg-white min-[375px]:top-[1.35rem] min-[375px]:h-4"
									aria-hidden="true"
								></span>

								<summary
									class="flex cursor-pointer list-none items-start justify-between gap-4 py-4 pl-5 pr-4 text-left marker:content-none [&::-webkit-details-marker]:hidden min-[375px]:py-5 min-[375px]:pl-6 min-[375px]:pr-5"
								>
									<span
										class="min-w-0 flex-1 font-display text-[clamp(1.05rem,2vw,1.25rem)] font-bold leading-snug tracking-[-0.02em]"
									>
										{item.question}
									</span>
									<span
										class="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center"
										aria-hidden="true"
									>
										<ChevronRight class="size-5 group-open:hidden" strokeWidth={2} />
										<ChevronDown class="hidden size-5 group-open:block" strokeWidth={2} />
									</span>
								</summary>

								<p
									class="m-0 pb-4 pl-5 pr-4 font-body text-[0.9375rem] font-normal leading-relaxed text-white/90 min-[375px]:pb-5 min-[375px]:pl-6 min-[375px]:pr-5 min-[375px]:text-[1rem]"
								>
									{item.answer}
								</p>
							</details>
						</li>
					{/each}
				</ul>
			</div>
		</div>
	</div>
</section>
