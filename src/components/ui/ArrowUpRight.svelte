<script lang="ts">
	import { ArrowUpRight as Icon } from '@lucide/svelte';

	interface Props {
		class?: string;
	}

	let { class: className = 'size-4' }: Props = $props();
</script>

<Icon class={className} strokeWidth={2} aria-hidden="true" />
