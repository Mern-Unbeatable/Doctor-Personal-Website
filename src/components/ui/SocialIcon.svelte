<script lang="ts">
	import { Icon, X, type LucideIconData } from '@lucide/svelte';

	interface Props {
		/** A known network id (x, facebook, instagram, youtube, linkedin); unknown ids render nothing. */
		name: string;
		class?: string;
	}

	let { name, class: className = 'size-4' }: Props = $props();

	// Lucide 1.66 no longer exports brand icons. These nodes are Lucide's own artwork, drawn by Lucide's Icon.
	const brands: Record<string, LucideIconData> = {
		facebook: {
			name: 'facebook',
			node: [['path', { d: 'M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z' }]],
		},
		instagram: {
			name: 'instagram',
			node: [
				['rect', { width: '20', height: '20', x: '2', y: '2', rx: '5', ry: '5' }],
				['path', { d: 'M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z' }],
				['line', { x1: '17.5', x2: '17.51', y1: '6.5', y2: '6.5' }],
			],
		},
		youtube: {
			name: 'youtube',
			node: [
				['path', { d: 'M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17' }],
				['path', { d: 'm10 15 5-3-5-3z' }],
			],
		},
		linkedin: {
			name: 'linkedin',
			node: [
				['path', { d: 'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z' }],
				['rect', { width: '4', height: '12', x: '2', y: '9' }],
				['circle', { cx: '4', cy: '4', r: '2' }],
			],
		},
	};

	const brand = $derived(brands[name]);
</script>

{#if name === 'x'}
	<X class={className} strokeWidth={1.75} aria-hidden="true" data-social-glyph />
{:else if brand}
	<Icon icon={brand} class={className} strokeWidth={1.75} aria-hidden="true" data-social-glyph />
{/if}
