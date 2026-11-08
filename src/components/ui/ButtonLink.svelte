<script lang="ts">
	import ArrowUpRight from './ArrowUpRight.svelte';

	interface Props {
		href: string;
		label: string;
		/** `solid` / `outline` are pills; `primary` is the small-radius dark button from the Figma pages. */
		variant?: 'solid' | 'outline' | 'primary';
		showArrow?: boolean;
		class?: string;
		shortLabel?: string;
	}

	let {
		href,
		label,
		variant = 'solid',
		showArrow = true,
		class: className = '',
		shortLabel,
	}: Props = $props();
</script>

<a
	href={href}
	class={[
		'inline-flex items-center justify-center gap-2 no-underline transition motion-safe:hover:-translate-y-px',
		(variant === 'solid') && 'rounded-full text-sm font-semibold leading-none',
		variant === 'solid' &&
			'bg-brand px-5 py-3.5 text-surface hover:bg-ink-deep',
		variant === 'outline' &&
			'rounded-lg border border-brand-soft bg-transparent px-3.5 py-2.5 text-sm font-normal leading-none text-ink hover:bg-brand hover:text-surface xs:px-4 xs:text-base laptop:px-5 laptop:py-3',
		variant === 'primary' &&
			'gap-3 rounded-lg bg-brand px-5 py-3 text-base font-normal leading-normal text-white hover:bg-feature xs:px-6 xs:py-3.5',
		className,
	]
		.filter(Boolean)
		.join(' ')}
>
	{#if shortLabel}
		<span class="hidden min-[360px]:inline">{label}</span>
		<span class="min-[360px]:hidden">{shortLabel}</span>
	{:else}
		<span>{label}</span>
	{/if}
	{#if showArrow}
		<ArrowUpRight class={variant === 'primary' ? 'size-4 xs:size-5' : 'size-3.5 xs:size-4'} />
	{/if}
</a>
