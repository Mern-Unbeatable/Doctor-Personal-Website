<script lang="ts">
	import ArrowUpRight from './ArrowUpRight.svelte';

	interface Props {
		href: string;
		label: string;
		variant?: 'solid' | 'outline';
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
		'inline-flex items-center justify-center gap-2 rounded-full text-sm font-semibold leading-none no-underline transition motion-safe:hover:-translate-y-px',
		variant === 'solid' &&
			'bg-brand px-5 py-3.5 text-surface hover:bg-ink-deep',
		variant === 'outline' &&
			'border border-ink/80 bg-transparent px-3.5 py-2.5 text-ink hover:bg-ink hover:text-surface min-[375px]:px-4 min-[375px]:text-[0.9375rem]',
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
		<ArrowUpRight class="size-3.5 min-[375px]:size-4" />
	{/if}
</a>
