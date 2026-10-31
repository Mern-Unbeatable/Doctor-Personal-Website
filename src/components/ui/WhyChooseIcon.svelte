<script lang="ts">
	import type { WhyChooseIconId } from '../../lib/why-choose/content';

	interface Props {
		name: WhyChooseIconId;
		class?: string;
	}

	let { name, class: className = 'size-5' }: Props = $props();
</script>

{#if name === 'heart-hand'}
	<!-- Hand holding heart — Figma card icon -->
	<svg class={className} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
		<path
			d="M12.1 6.35c.55-.85 1.5-1.4 2.55-1.4 1.7 0 3.05 1.35 3.05 3.05 0 2.35-2.05 4.15-4.85 6.35L12 15.1l-.85-.75C8.35 12.15 6.3 10.35 6.3 8c0-1.7 1.35-3.05 3.05-3.05 1.05 0 2 .55 2.55 1.4Z"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linejoin="round"
		/>
		<path
			d="M5.5 13.75c0 2.4 2.35 4.25 6.5 4.25s6.5-1.85 6.5-4.25c0-1.15-.7-2.15-1.85-2.85"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
		/>
		<path
			d="M8.2 12.4c-.95.45-1.55 1.25-1.55 2.2"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
		/>
	</svg>
{:else if name === 'shield-user'}
	<!-- Shield with user silhouette -->
	<svg class={className} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
		<path
			d="M12 3.25 4.75 6.1v5.35c0 4.55 3.1 7.7 7.25 8.95 4.15-1.25 7.25-4.4 7.25-8.95V6.1L12 3.25Z"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linejoin="round"
		/>
		<circle cx="12" cy="10.1" r="2.15" stroke="currentColor" stroke-width="1.5" />
		<path
			d="M8.55 15.35c1-1.35 2.15-2 3.45-2s2.45.65 3.45 2"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
		/>
	</svg>
{:else if name === 'guidance'}
	<!-- Upward cursor / navigation arrow -->
	<svg class={className} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
		<path
			d="M12 3.5 19.25 15.25h-4.1V20.5h-6.3v-5.25H4.75L12 3.5Z"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linejoin="round"
		/>
	</svg>
{:else}
	<!-- Hands cupping medical cross -->
	<svg class={className} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
		<path
			d="M4.75 14.25c0-2.35 1.55-4.15 3.5-4.85M19.25 14.25c0-2.35-1.55-4.15-3.5-4.85"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
		/>
		<path
			d="M6.25 18.5c-1.35-.75-2.25-2.05-2.25-3.6 0-.55.1-1.05.3-1.5M17.75 18.5c1.35-.75 2.25-2.05 2.25-3.6 0-.55-.1-1.05-.3-1.5"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
		/>
		<path
			d="M12 7.25v7M9.25 10.75h5.5"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
		/>
		<path
			d="M8.5 18.75h7"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
		/>
	</svg>
{/if}
