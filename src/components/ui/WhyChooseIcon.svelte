<script lang="ts">
	import { HandHeart, Handshake, Navigation2, ShieldUser } from '@lucide/svelte';
	import type { WhyChooseIconId } from '../../lib/why-choose/content';

	interface Props {
		name: WhyChooseIconId;
		class?: string;
	}

	let { name, class: className = 'size-6' }: Props = $props();

	const stroke = 1.75;
</script>

{#if name === 'hand-heart'}
	<HandHeart class={className} strokeWidth={stroke} aria-hidden="true" />
{:else if name === 'shield-user'}
	<ShieldUser class={className} strokeWidth={stroke} aria-hidden="true" />
{:else if name === 'navigation-2'}
	<Navigation2 class={className} strokeWidth={stroke} aria-hidden="true" />
{:else}
	<Handshake class={className} strokeWidth={stroke} aria-hidden="true" />
{/if}
