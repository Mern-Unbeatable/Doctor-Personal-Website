<script lang="ts">
	/**
	 * The one "are you sure?" popup, used by the doctor and compounder dashboard (where a small script fills in the text, see
	 * dashboard-ui.ts) and by the patient's documents (where it is driven by `open`, `onconfirm` and `oncancel`).
	 */
	interface Props {
		/** Shows the popup. Closing it, by either button or Esc, sets this back to false. */
		open?: boolean;
		title?: string;
		message?: string;
		confirmLabel?: string;
		cancelLabel?: string;
		onconfirm?: () => void;
		oncancel?: () => void;
		/** Tells popups apart when one page holds several (tests and scripts can find this one). */
		name?: string;
	}

	let { open = $bindable(false), title = 'Delete?', message = '', confirmLabel = 'Delete', cancelLabel = 'Cancel', onconfirm, oncancel, name = undefined }: Props = $props();
	const uid = $props.id();

	let dialog = $state<HTMLDialogElement>();

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			dialog.returnValue = 'no';
			dialog.showModal();
			dialog.querySelector<HTMLButtonElement>('[data-confirm-no]')?.focus();
		} else if (!open && dialog.open) dialog.close('no');
	});

	function onclose() {
		const confirmed = dialog?.returnValue === 'yes';
		open = false;
		if (confirmed) onconfirm?.();
		else oncancel?.();
	}
</script>

<dialog
	bind:this={dialog}
	data-confirm-dialog
	data-confirm-name={name}
	aria-labelledby="{uid}-title"
	aria-describedby="{uid}-message"
	{onclose}
	class="m-auto w-[min(92vw,26rem)] rounded-3xl border-0 bg-surface p-0 text-ink shadow-[0_24px_60px_rgb(20_20_20/0.3)] backdrop:bg-ink/50 backdrop:backdrop-blur-[2px]"
>
	<div class="flex flex-col gap-3 p-6">
		<span aria-hidden="true" data-confirm-icon class="grid size-11 place-items-center rounded-full bg-red-100 text-red-600">
			<svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
				<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6M10 11v6M14 11v6"></path>
			</svg>
		</span>
		<h2 id="{uid}-title" data-confirm-title class="m-0 font-display text-xl font-semibold">{title}</h2>
		<p id="{uid}-message" data-confirm-message class="m-0 text-sm leading-relaxed text-muted">{message}</p>
	</div>
	<div class="flex justify-end gap-3 border-t border-line px-6 py-4">
		<button
			type="button"
			data-confirm-no
			onclick={() => dialog?.close('no')}
			class="cursor-pointer rounded-lg border border-card-border bg-transparent px-5 py-2.5 font-body text-sm font-medium text-brand transition hover:bg-mist/60"
		>
			{cancelLabel}
		</button>
		<button
			type="button"
			data-confirm-yes
			onclick={() => dialog?.close('yes')}
			class="cursor-pointer rounded-lg border-0 bg-ink px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-ink-deep"
		>
			{confirmLabel}
		</button>
	</div>
</dialog>
