<script lang="ts">
	/**
	 * A small bar chart made of plain boxes, so it scales with the page and every bar is also a readable list item.
	 * `vertical` puts the bars side by side (one per day, week or month); `horizontal` puts one bar per row (chambers).
	 */
	interface Bar {
		key: string;
		/** Short text under (or beside) the bar. */
		label: string;
		value: number;
	}

	interface Props {
		/** Matches [data-chart="..."] in tests and styles. */
		name: string;
		title: string;
		bars: readonly Bar[];
		format: (value: number) => string;
		orientation?: 'vertical' | 'horizontal';
	}

	let { name, title, bars, format, orientation = 'vertical' }: Props = $props();

	const MIN_BAR_PERCENT = 2;
	const max = $derived(Math.max(1, ...bars.map((bar) => bar.value)));
	const percentOf = (value: number) => Math.max(value === 0 ? 0 : MIN_BAR_PERCENT, Math.round((value / max) * 100));
	const summary = $derived(`${title}: ${bars.map((bar) => `${bar.label} ${format(bar.value)}`).join(', ')}`);
</script>

<figure data-chart={name} aria-label={summary} class="m-0 flex min-w-0 flex-col gap-3 rounded-2xl border border-card-border/40 bg-mist-light/30 p-4 xs:p-5">
	<figcaption class="font-body text-sm font-medium text-ink">{title}</figcaption>

	{#if orientation === 'vertical'}
		<ul class="m-0 flex h-44 list-none items-end gap-1 p-0 xs:gap-1.5">
			{#each bars as bar, index (bar.key)}
				<li class="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5" aria-label={`${bar.label}: ${format(bar.value)}`}>
					<span
						data-bar
						data-value={bar.value}
						title={`${bar.label}: ${format(bar.value)}`}
						class={['block w-full rounded-t-md', index === bars.length - 1 ? 'bg-feature' : 'bg-brand-soft']}
						style={`height: ${percentOf(bar.value)}%`}
					></span>
					<span class="w-full truncate text-center font-body text-[0.68rem] leading-none text-muted xs:text-xs">{bar.label}</span>
				</li>
			{/each}
		</ul>
	{:else}
		<ul class="m-0 flex list-none flex-col gap-3 p-0">
			{#each bars as bar (bar.key)}
				<li class="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] items-center gap-x-3 gap-y-1 xs:grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto]" aria-label={`${bar.label}: ${format(bar.value)}`}>
					<span class="truncate font-body text-sm text-ink">{bar.label}</span>
					<span class="block h-3 min-w-0 rounded-full bg-mist/70">
						<span data-bar data-value={bar.value} title={`${bar.label}: ${format(bar.value)}`} class="block h-full rounded-full bg-brand" style={`width: ${percentOf(bar.value)}%`}></span>
					</span>
					<span class="col-span-2 font-body text-sm text-muted xs:col-span-1">{format(bar.value)}</span>
				</li>
			{/each}
		</ul>
	{/if}
</figure>
