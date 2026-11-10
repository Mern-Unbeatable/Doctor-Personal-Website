<script lang="ts">
	interface Stat {
		value: string;
		label: string;
	}

	interface Props {
		items: readonly Stat[];
		class?: string;
	}

	let { items, class: className = '' }: Props = $props();
</script>

<dl class={['m-0 flex flex-wrap gap-5 min-[425px]:gap-8 md:gap-14', className].filter(Boolean).join(' ')}>
	{#each items as item}
		<div data-stat-item class="m-0 min-w-30 text-center max-md:min-w-0 max-md:flex-1">
			<dt
				data-stat-value
				class="m-0 font-display text-[clamp(1.75rem,2.9vw,2.5rem)] font-normal leading-none tracking-[-0.02em] text-brand"
			>
				{item.value}
			</dt>
			<dd
				data-stat-label
				class="m-0 mt-2 font-body text-[0.9375rem] font-normal leading-snug text-brand/80 max-md:whitespace-nowrap max-[26rem]:text-[0.8125rem] md:text-base"
			>
				{item.label}
			</dd>
		</div>
	{/each}
</dl>
