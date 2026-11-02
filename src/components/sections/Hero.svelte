<script lang="ts">
	import ButtonLink from '../ui/ButtonLink.svelte';
	import StatGroup from '../ui/StatGroup.svelte';
	import { SITE_CONTAINER } from '../../lib/ui/classes';
	import {
		HERO_CREDENTIALS,
		HERO_IMAGE,
		HERO_PRIMARY_CTA,
		HERO_STATS,
		HERO_TITLE,
	} from '../../lib/hero/content';
	import { SITE_BRAND, SITE_CONTACT_CTA, SITE_NAV_LINKS } from '../../lib/site/nav';

	let menuOpen = $state(false);

	function closeMenu() {
		menuOpen = false;
	}

	function toggleMenu() {
		menuOpen = !menuOpen;
	}
</script>

<section
	id="hero"
	aria-labelledby="hero-heading"
	class="relative isolate h-screen min-h-screen w-full overflow-hidden bg-surface bg-[repeating-linear-gradient(90deg,transparent_0,transparent_18px,rgb(54_86_95/0.045)_18px,rgb(54_86_95/0.045)_19px)]"
>
	<header class="absolute inset-x-0 top-0 z-40 w-full pt-4 md:pt-5">
		<div class={SITE_CONTAINER}>
			<div
				class="flex items-center justify-between gap-3 rounded-full border border-white/70 bg-white/75 px-3 py-2 shadow-[0_10px_30px_rgb(20_20_20/0.06)] backdrop-blur-md md:px-4"
			>
				<a
					href="/"
					class="shrink-0 px-2 font-display text-[0.95rem] font-bold tracking-tight text-ink no-underline min-[375px]:text-base"
				>
					{SITE_BRAND}
				</a>

				<nav class="hidden items-center gap-1 md:flex min-[1020px]:gap-2" aria-label="Primary">
					{#each SITE_NAV_LINKS as link}
						<a
							href={link.href}
							class="rounded-full px-3 py-2 text-sm font-medium text-ink-deep no-underline transition hover:bg-brand-soft/10 hover:text-ink"
						>
							{link.label}
						</a>
					{/each}
				</nav>

				<details class="relative md:hidden" bind:open={menuOpen}>
					<summary
						class="list-none rounded-full border border-ink/15 px-3 py-2 text-sm font-semibold text-ink marker:content-none [&::-webkit-details-marker]:hidden"
						onclick={(event) => {
							event.preventDefault();
							toggleMenu();
						}}
					>
						Menu
					</summary>
					{#if menuOpen}
						<nav
							class="absolute right-0 top-[calc(100%+0.5rem)] z-50 flex min-w-44 flex-col gap-1 rounded-2xl border border-line bg-white p-2 shadow-lg"
							aria-label="Mobile"
						>
							{#each SITE_NAV_LINKS as link}
								<a
									href={link.href}
									class="rounded-xl px-3 py-2 text-sm font-medium text-ink-deep no-underline hover:bg-surface"
									onclick={closeMenu}
								>
									{link.label}
								</a>
							{/each}
						</nav>
					{/if}
				</details>

				<ButtonLink
					href={SITE_CONTACT_CTA.href}
					label={SITE_CONTACT_CTA.label}
					shortLabel={SITE_CONTACT_CTA.shortLabel}
					variant="outline"
					class="shrink-0"
				/>
			</div>
		</div>
	</header>

	<div
		class="pointer-events-none absolute inset-x-0 top-[36%] z-1 w-full -translate-y-1/2 max-md:relative max-md:top-auto max-md:pt-24 max-md:translate-y-0"
	>
		<div class={SITE_CONTAINER}>
			<div class="@container relative w-full pl-5 pr-3 md:pl-6 md:pr-4">
				<h1 id="hero-heading" class="m-0 w-full">
					<span
						class="block w-full whitespace-nowrap bg-linear-to-b from-[#5f737b] via-[#8a9ea6] to-[rgb(226_240_240/0.25)] bg-clip-text text-left font-display text-[clamp(3.25rem,15cqi,12.5rem)] font-bold leading-[0.84] tracking-[-0.045em] text-transparent max-md:whitespace-normal max-md:text-[clamp(2.5rem,13vw,4.5rem)] max-md:leading-none"
					>
						{HERO_TITLE}
					</span>
				</h1>
				<p
					class="absolute top-[calc(100%+0.85rem)] right-3 z-26 m-0 whitespace-nowrap text-right font-body text-[clamp(0.95rem,1.8cqi,1.15rem)] font-medium leading-tight tracking-[0.01em] text-brand-soft md:right-4 md:top-[calc(100%+1.15rem)] max-md:relative max-md:top-auto max-md:right-auto max-md:mt-3.5 max-md:text-center"
				>
					{HERO_CREDENTIALS}
				</p>
			</div>
		</div>
	</div>

	<div
		class="pointer-events-none absolute bottom-0 left-1/2 z-20 flex h-[min(86vh,52rem)] w-[min(72vw,50rem)] -translate-x-1/2 items-end justify-center max-md:relative max-md:left-auto max-md:mx-auto max-md:h-[min(68vh,33rem)] max-md:w-[min(94vw,30rem)] max-md:translate-x-0"
	>
		<img
			src={HERO_IMAGE.src}
			alt={HERO_IMAGE.alt}
			width={HERO_IMAGE.width}
			height={HERO_IMAGE.height}
			class="block h-full w-auto max-w-full object-contain object-bottom mix-blend-screen mask-[linear-gradient(to_bottom,#000_0%,#000_62%,rgb(0_0_0/0.85)_78%,transparent_100%)]"
			decoding="async"
			fetchpriority="high"
		/>
	</div>

	<div
		class="absolute inset-x-0 bottom-6 z-30 w-full md:bottom-10 max-md:relative max-md:bottom-auto max-md:pb-8 max-md:pt-4"
	>
		<div class={SITE_CONTAINER}>
			<div
				class="flex flex-wrap items-end justify-between gap-5 px-3 md:px-4 max-md:flex-col max-md:items-stretch"
			>
				<ButtonLink
					href={HERO_PRIMARY_CTA.href}
					label={HERO_PRIMARY_CTA.label}
					variant="solid"
					class="max-md:w-full"
				/>
				<StatGroup items={HERO_STATS} class="max-md:w-full max-md:justify-between" />
			</div>
		</div>
	</div>
</section>
