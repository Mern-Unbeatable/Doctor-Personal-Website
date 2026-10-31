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

<dl class={['m-0 flex flex-wrap gap-5 min-[425px]:gap-8 md:gap-12', className].filter(Boolean).join(' ')}>
	{#each items as item}
		<div class="m-0 min-w-[7.5rem] max-md:min-w-0 max-md:flex-1">
			<dt
				class="m-0 font-display text-[clamp(1.5rem,3vw,2.35rem)] font-extrabold leading-none tracking-[-0.03em] text-ink"
			>
				{item.value}
			</dt>
			<dd class="mt-1.5 m-0 text-sm font-medium leading-snug text-muted">
				{item.label}
			</dd>
		</div>
	{/each}
</dl>
