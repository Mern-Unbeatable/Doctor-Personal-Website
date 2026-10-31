<script lang="ts">
	import ButtonLink from '../ui/ButtonLink.svelte';
	import {
		ABOUT_CTA,
		ABOUT_DESCRIPTION,
		ABOUT_HEADING,
		ABOUT_IMAGE,
		ABOUT_LAYOUT,
	} from '../../lib/about/content';
	import { SITE_CONTAINER } from '../../lib/ui/classes';
</script>

<section
	id={ABOUT_LAYOUT.sectionId}
	aria-labelledby={ABOUT_LAYOUT.headingId}
	class="w-full bg-surface"
>
	<div class="{SITE_CONTAINER} pb-[clamp(3.75rem,8vw,6.25rem)] pt-[clamp(7.5rem,16vw,12.5rem)]">
		<!-- Literal Tailwind classes only — dynamic class strings are not detected by the scanner -->
		<div
			class="flex flex-col items-stretch gap-8 min-[768px]:gap-12 min-[1020px]:flex-row min-[1020px]:items-center min-[1020px]:gap-20"
		>
			<figure
				class="m-0 w-full min-[1020px]:h-112 min-[1020px]:w-[min(62%,36rem)] min-[1020px]:shrink-0"
			>
				<img
					src={ABOUT_IMAGE.src}
					alt={ABOUT_IMAGE.alt}
					width={ABOUT_IMAGE.width}
					height={ABOUT_IMAGE.height}
					class="h-auto w-full rounded-[1.75rem] object-cover object-center min-[375px]:rounded-4xl min-[768px]:rounded-[2.5rem] min-[1020px]:h-full min-[1020px]:w-full"
					loading="lazy"
					decoding="async"
				/>
			</figure>

			<div
				class="flex w-full flex-col items-start justify-center gap-5 text-left min-[375px]:gap-6 min-[1020px]:flex-1 min-[1020px]:gap-8"
			>
				<h2
					id={ABOUT_LAYOUT.headingId}
					class="m-0 font-display text-[clamp(2.75rem,5vw,3.75rem)] font-bold leading-none tracking-[-0.03em] text-ink"
				>
					{ABOUT_HEADING}
				</h2>

				<p
					class="m-0 max-w-[22em] font-body text-[clamp(1.5rem,3vw,1.875rem)] font-normal leading-[1.333] text-ink"
				>
					{ABOUT_DESCRIPTION.line1Prefix}<strong class="font-semibold">{ABOUT_DESCRIPTION.emphasis}</strong><br />
					{ABOUT_DESCRIPTION.line2}<br />
					{ABOUT_DESCRIPTION.line3}
				</p>

				<ButtonLink href={ABOUT_CTA.href} label={ABOUT_CTA.label} variant="solid" />
			</div>
		</div>
	</div>
</section>
