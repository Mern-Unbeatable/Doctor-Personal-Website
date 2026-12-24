<script lang="ts">
	import { PACKAGE_CATEGORIES, type PackageCategory } from '../../lib/fees/content';
	import { nextCategory } from '../../lib/fees/toggle';

	interface Props {
		/** Name of the group for screen readers. */
		label: string;
		labels: Record<PackageCategory, string>;
		/** The package lists on the page that this toggle shows and hides: [data-package-panel="<category>"], with the id <prefix><category>. A plain string, because props of an island cannot be functions. */
		panelIdPrefix: string;
		initial?: PackageCategory;
		/** The order of the options, left to right. */
		order?: readonly PackageCategory[];
	}

	let { label, labels, panelIdPrefix, initial = 'offline', order = PACKAGE_CATEGORIES }: Props = $props();

	let active = $state<PackageCategory>(initial);
	let root: HTMLElement | undefined = $state();
	let buttons = $state<HTMLButtonElement[]>([]);

	// Show the active list and hide the others. The lists are rendered by the page itself, so the first view works without scripts.
	$effect(() => {
		const scope = root?.closest('[data-package-root]');
		for (const panel of scope?.querySelectorAll<HTMLElement>('[data-package-panel]') ?? []) {
			panel.hidden = panel.dataset.packagePanel !== active;
		}
	});

	function select(category: PackageCategory) {
		active = category;
	}

	function onKeydown(event: KeyboardEvent) {
		const target = nextCategory(active, event.key, order);
		if (!target) return;
		event.preventDefault();
		select(target);
		buttons[order.indexOf(target)]?.focus();
	}
</script>

<div
	bind:this={root}
	role="tablist"
	aria-label={label}
	data-package-tabs
	tabindex="-1"
	onkeydown={onKeydown}
	class="mx-auto flex w-fit max-w-full items-center gap-1 rounded-full border border-brand-soft bg-mist/60 p-1"
>
	{#each order as category, index (category)}
		<button
			bind:this={buttons[index]}
			type="button"
			role="tab"
			id={`package-tab-${category}`}
			data-package-tab={category}
			aria-selected={active === category}
			aria-controls={`${panelIdPrefix}${category}`}
			tabindex={active === category ? 0 : -1}
			onclick={() => select(category)}
			class={[
				'min-w-24 cursor-pointer rounded-full border-0 px-6 py-2.5 font-body text-base leading-none transition-colors duration-200 xs:min-w-28',
				active === category ? 'bg-brand font-medium text-surface shadow-sm' : 'bg-transparent font-normal text-ink hover:bg-brand-soft/20',
			]}
		>
			{labels[category]}
		</button>
	{/each}
</div>
