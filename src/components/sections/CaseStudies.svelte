<script lang="ts">
	import ArrowUpRight from '../ui/ArrowUpRight.svelte';
	import {
		CASE_STUDIES,
		CASE_STUDIES_CARD_CTA,
		CASE_STUDIES_CTA,
		CASE_STUDIES_HEADING,
		CASE_STUDIES_LAYOUT,
	} from '../../lib/case-studies/content';
	import { SITE_CONTAINER } from '../../lib/ui/classes';
</script>

<section
	id={CASE_STUDIES_LAYOUT.sectionId}
	aria-labelledby={CASE_STUDIES_LAYOUT.headingId}
	class="w-full bg-surface py-[clamp(3rem,7vw,5rem)]"
>
	<div class={SITE_CONTAINER}>
		<header
			class="mb-8 flex flex-wrap items-center justify-between gap-4 min-[768px]:mb-10 min-[1020px]:mb-12"
		>
			<h2
				id={CASE_STUDIES_LAYOUT.headingId}
				class="m-0 font-display text-[clamp(2rem,4.2vw,3.25rem)] font-bold leading-none tracking-[-0.03em] text-ink"
			>
				{CASE_STUDIES_HEADING}
			</h2>

			<a
				href={CASE_STUDIES_CTA.href}
				class="inline-flex items-center gap-3 rounded-2xl bg-brand py-3 pl-5 pr-2 no-underline transition hover:bg-ink-deep min-[375px]:gap-4 min-[375px]:rounded-[1.15rem] min-[375px]:py-3.5 min-[375px]:pl-6 min-[375px]:pr-2.5"
			>
				<span class="font-body text-[0.9375rem] font-medium leading-normal text-white min-[375px]:text-[1rem]">
					{CASE_STUDIES_CTA.label}
				</span>
				<span
					class="inline-flex size-9 items-center justify-center rounded-[0.7rem] bg-feature text-white min-[375px]:size-10 min-[375px]:rounded-xl"
					aria-hidden="true"
				>
					<ArrowUpRight class="size-4 min-[375px]:size-5" />
				</span>
			</a>
		</header>

		<ul
			class="m-0 grid list-none grid-cols-1 gap-5 p-0 min-[768px]:grid-cols-2 min-[768px]:gap-6"
		>
			{#each CASE_STUDIES as study (study.id)}
				<li>
					<a
						href={study.href}
						class="group grid h-full grid-cols-1 gap-3 no-underline min-[480px]:grid-cols-2 min-[480px]:gap-4"
					>
						<figure
							class="relative m-0 min-h-[12rem] overflow-hidden rounded-[1.35rem] min-[375px]:rounded-[1.5rem] min-[480px]:min-h-0 min-[1020px]:rounded-[1.75rem]"
						>
							<img
								src={study.image.src}
								alt={study.image.alt}
								width={study.image.width}
								height={study.image.height}
								class="h-full w-full object-cover object-center transition duration-300 ease-out group-hover:scale-[1.03]"
								loading="lazy"
								decoding="async"
							/>
						</figure>

						<div
							class="flex min-h-[12rem] flex-col justify-between gap-6 rounded-[1.35rem] bg-feature p-5 text-white min-[375px]:min-h-[13rem] min-[375px]:rounded-[1.5rem] min-[375px]:p-6 min-[1020px]:rounded-[1.75rem] min-[1020px]:p-7"
						>
							<h3
								class="m-0 font-display text-[clamp(1.15rem,2vw,1.45rem)] font-bold leading-snug tracking-[-0.02em]"
							>
								{study.title}
							</h3>

							<div
								class="flex items-center justify-between gap-3 rounded-2xl bg-surface py-2.5 pl-4 pr-2 min-[375px]:rounded-[1.15rem] min-[375px]:py-3 min-[375px]:pl-5 min-[375px]:pr-2.5"
							>
								<span
									class="min-w-0 font-body text-[0.9375rem] font-medium leading-normal text-ink min-[375px]:text-[1rem]"
								>
									{CASE_STUDIES_CARD_CTA}
								</span>
								<span
									class="inline-flex size-9 shrink-0 items-center justify-center rounded-[0.7rem] bg-brand text-white transition group-hover:bg-ink-deep min-[375px]:size-10 min-[375px]:rounded-xl"
									aria-hidden="true"
								>
									<ArrowUpRight class="size-4 min-[375px]:size-5" />
								</span>
							</div>
						</div>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</section>
