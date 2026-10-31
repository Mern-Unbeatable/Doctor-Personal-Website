<script lang="ts">
	interface Props {
		class?: string;
	}

	let { class: className = 'size-4' }: Props = $props();
</script>

<svg
	class={className}
	viewBox="0 0 24 24"
	fill="none"
	xmlns="http://www.w3.org/2000/svg"
	aria-hidden="true"
	focusable="false"
>
	<path
		d="M7 17L17 7M17 7H9M17 7V15"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
	></path>
</svg>
