<script lang="ts">
	import ArrowUpRight from '../ui/ArrowUpRight.svelte';
	import {
		FEE_PLANS,
		FEES_HEADING,
		FEES_LAYOUT,
		FEES_SUBTITLE,
	} from '../../lib/fees/content';
	import { SITE_CONTAINER } from '../../lib/ui/classes';
</script>

<section
	id={FEES_LAYOUT.sectionId}
	aria-labelledby={FEES_LAYOUT.headingId}
	class="w-full bg-surface py-[clamp(3rem,7vw,5rem)]"
>
	<div class={SITE_CONTAINER}>
		<header class="mx-auto mb-10 max-w-2xl text-center min-[768px]:mb-12">
			<h2
				id={FEES_LAYOUT.headingId}
				class="m-0 font-display text-[clamp(2rem,4.2vw,3rem)] font-bold leading-none tracking-[-0.03em] text-ink"
			>
				{FEES_HEADING}
			</h2>
			<p
				class="mt-3 mb-0 font-body text-[clamp(0.9375rem,1.6vw,1.0625rem)] font-normal leading-relaxed text-muted"
			>
				{FEES_SUBTITLE}
			</p>
		</header>

		<ul
			class="m-0 grid list-none grid-cols-1 gap-5 p-0 min-[768px]:grid-cols-2 min-[768px]:gap-6 min-[1020px]:grid-cols-3"
		>
			{#each FEE_PLANS as plan (plan.id)}
				<li
					class={[
						'flex flex-col rounded-[1.75rem] p-7 min-[375px]:rounded-[2rem] min-[375px]:p-8 min-[1020px]:p-9',
						plan.featured
							? 'bg-feature text-white shadow-[0_18px_40px_rgb(20_20_20/0.18)] min-[768px]:max-[1019px]:col-span-2 min-[1020px]:col-span-1 min-[1020px]:-translate-y-2'
							: 'border border-card-border bg-surface text-ink',
					].join(' ')}
				>
					<h3
						class={[
							'm-0 font-display text-[clamp(1.2rem,2.1vw,1.45rem)] font-bold leading-snug tracking-[-0.02em]',
							plan.featured ? 'text-white' : 'text-ink',
						].join(' ')}
					>
						{plan.name}
					</h3>

					<p class="mt-5 mb-0 flex items-baseline gap-1.5">
						<span
							class={[
								'font-display text-[clamp(2.75rem,5.2vw,3.5rem)] font-bold leading-none tracking-[-0.04em]',
								plan.featured ? 'text-white' : 'text-ink',
							].join(' ')}
						>
							{plan.price}
						</span>
						<span
							class={[
								'font-body text-[1rem] font-normal',
								plan.featured ? 'text-white/70' : 'text-muted',
							].join(' ')}
						>
							{plan.period}
						</span>
					</p>

					<p
						class={[
							'mt-7 mb-4 font-body text-[0.95rem] font-medium',
							plan.featured ? 'text-white' : 'text-ink',
						].join(' ')}
					>
						{plan.includesLabel}
					</p>

					<ul class="m-0 flex flex-1 list-none flex-col gap-3.5 p-0">
						{#each plan.features as feature}
							<li class="flex items-start gap-3">
								<span
									class={[
										'mt-px inline-flex size-5 shrink-0 items-center justify-center font-body text-[1.05rem] font-normal leading-none',
										plan.featured ? 'text-white/85' : 'text-muted',
									].join(' ')}
									aria-hidden="true"
								>
									+
								</span>
								<span
									class={[
										'font-body text-[0.9375rem] font-normal leading-snug',
										plan.featured ? 'text-white/95' : 'text-muted',
									].join(' ')}
								>
									{feature}
								</span>
							</li>
						{/each}
					</ul>

					<a
						href={plan.cta.href}
						class={[
							'mt-9 inline-flex w-full items-center justify-between gap-3 rounded-2xl py-2.5 pl-5 pr-2 no-underline transition min-[375px]:rounded-[1.15rem] min-[375px]:py-3 min-[375px]:pl-6 min-[375px]:pr-2.5',
							plan.featured
								? 'border border-white/80 bg-transparent text-white hover:bg-white/10'
								: 'border border-card-border bg-transparent text-ink hover:bg-white/50',
						].join(' ')}
					>
						<span class="font-body text-[1.125rem] font-medium leading-normal min-[375px]:text-[1.25rem]">
							{plan.cta.label}
						</span>
						<span
							class="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white min-[375px]:size-12"
							aria-hidden="true"
						>
							<ArrowUpRight class="size-8 min-[375px]:size-9" />
						</span>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</section>
