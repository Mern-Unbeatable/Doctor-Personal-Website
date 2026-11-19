<script lang="ts">
	import { CircleCheck, CircleAlert, X } from '@lucide/svelte';
	import { fly } from 'svelte/transition';
	import { dismissToast, toasts } from '../../lib/ui/toast';

	/** The words for the close button, in the visitor's language. */
	interface Props {
		closeLabel?: string;
	}

	let { closeLabel = 'Close' }: Props = $props();

	/** No sliding for people who asked their device for less motion. */
	const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
</script>

<div data-toast-region aria-live="polite" class="pointer-events-none fixed inset-x-4 bottom-4 z-60 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end">
	{#each $toasts as item (item.id)}
		<div
			data-toast={item.kind}
			role={item.kind === 'error' ? 'alert' : 'status'}
			transition:fly={{ y: reduced() ? 0 : 16, duration: reduced() ? 0 : 220 }}
			class={['pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl px-4 py-3 font-body text-sm font-medium text-surface shadow-[0_12px_30px_rgb(20_20_20/0.22)] sm:w-auto', item.kind === 'error' ? 'bg-ink' : 'bg-brand']}
		>
			{#if item.kind === 'error'}<CircleAlert class="size-5 shrink-0" aria-hidden="true" />{:else}<CircleCheck class="size-5 shrink-0" aria-hidden="true" />{/if}
			<span class="min-w-0 flex-1 wrap-break-word">{item.message}</span>
			<button type="button" data-toast-close onclick={() => dismissToast(item.id)} class="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-surface/80 transition hover:bg-surface/15 hover:text-surface">
				<X class="size-4" aria-hidden="true" /><span class="sr-only">{closeLabel}</span>
			</button>
		</div>
	{/each}
</div>
