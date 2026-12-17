<script lang="ts">
	import { FileText } from '@lucide/svelte';
	import { DOCUMENT_TYPES, HEADER_BYTES, MAX_PREVIEW_BYTES, formatSize, inferType, matchesKind, newDocument, validateFile, type DocumentType, type PatientDocument } from '../../lib/portal/documents';
	import { fillTemplate } from '../../lib/auth-ui/format';
	import { putFile } from '../../lib/portal/file-store';
	import type { PortalText } from '../../lib/portal/text';
	import { isApiError } from '../../lib/api/client';
	import { showToast } from '../../lib/ui/toast';

	/**
	 * The paperclip in the patient's chat: choose a file, give it a name, and it goes to the doctor as a document (it shows
	 * in the documents list, with a card in the chat). The parent sends the file; without a backend it stays in this browser.
	 */
	interface Props {
		text: PortalText;
		/** The patient's phone number. */
		patient: string;
		open: boolean;
		/** The file goes with the document so the parent can send it to the documents API. */
		onSend: (doc: PatientDocument, file: File) => void | Promise<void>;
	}

	let { text, patient, open = $bindable(), onSend }: Props = $props();

	const FIELD =
		'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20';

	let dialog = $state<HTMLDialogElement>();
	let chosen = $state<File | null>(null);
	let name = $state('');
	let type = $state<DocumentType>('document');
	let error = $state('');
	let sending = $state(false);

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			chosen = null;
			name = '';
			type = 'document';
			error = '';
			sending = false;
			dialog.showModal();
		} else if (!open && dialog.open) dialog.close();
	});

	async function looksReal(file: File): Promise<boolean> {
		try {
			return matchesKind(new Uint8Array(await file.slice(0, HEADER_BYTES).arrayBuffer()), file.type);
		} catch {
			return false;
		}
	}

	async function choose(file: File | undefined) {
		if (!file) return;
		const check = validateFile(file);
		if (!check.ok) {
			chosen = null;
			error = text[`doc.error.${check.reason}`];
			return;
		}
		if (!(await looksReal(file))) {
			chosen = null;
			error = text['doc.error.damaged'];
			return;
		}
		error = '';
		chosen = file;
		type = inferType(file);
	}

	function readAsDataUrl(file: File): Promise<string | undefined> {
		if (file.size > MAX_PREVIEW_BYTES) return Promise.resolve(undefined);
		return new Promise((resolve) => {
			const reader = new FileReader();
			reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
			reader.onerror = () => resolve(undefined);
			reader.readAsDataURL(file);
		});
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!chosen) {
			error = text['doc.error.noFile'];
			return;
		}
		sending = true;
		const file = chosen;
		const dataUrl = await readAsDataUrl(file);
		const doc = newDocument({ name, type, file: { name: file.name, type: file.type, size: file.size }, patient, dataUrl }, Date.now());
		if (!dataUrl) await putFile(doc.id, file);
		try {
			await onSend(doc, file);
		} catch (caught) {
			sending = false;
			error = isApiError(caught) && caught.message ? caught.message : text['doc.upload.failed'];
			return;
		}
		showToast(text['doc.upload.success']);
		open = false;
	}
</script>

<dialog
	bind:this={dialog}
	data-attach-dialog
	aria-labelledby="chat-attach-title"
	onclose={() => (open = false)}
	class="m-auto w-[min(92vw,30rem)] rounded-3xl border-0 bg-surface p-0 text-ink shadow-[0_24px_60px_rgb(20_20_20/0.3)] backdrop:bg-ink/50 backdrop:backdrop-blur-[2px]"
>
	<form data-attach-form onsubmit={submit} novalidate class="flex flex-col gap-4 p-6">
		<div class="flex flex-col gap-1">
			<h2 id="chat-attach-title" class="m-0 font-display text-xl font-semibold">{text['chat.attach.title']}</h2>
			<p class="m-0 text-sm text-muted">{text['chat.attach.hint']}</p>
		</div>
		<label class={['flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center font-body text-sm text-ink transition hover:bg-mist/40', chosen ? 'border-brand bg-mist/60' : 'border-card-border/70 bg-mist-light/30']}>
			{#if chosen}
				<FileText class="size-6 text-brand" aria-hidden="true" />
				<span data-attach-chosen class="max-w-full wrap-break-word font-medium text-ink">{fillTemplate(text['doc.upload.chosen'], { name: chosen.name })}</span>
				<span class="text-xs text-muted">{formatSize(chosen.size, text['portal.dateLocale'])} · {text['doc.upload.browse']}</span>
			{:else}
				<span class="font-medium text-brand underline underline-offset-2">{text['doc.upload.browse']}</span>
				<span class="text-xs text-muted">{text['doc.upload.hint']}</span>
			{/if}
			<input data-attach-file type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" onchange={(event) => choose(event.currentTarget.files?.[0])} class="sr-only" />
		</label>
		<div class="grid gap-4 sm:grid-cols-2">
			<label class="flex flex-col gap-1.5">
				<span class="font-body text-sm font-medium text-ink">{text['doc.upload.name']}</span>
				<input data-attach-name bind:value={name} autocomplete="off" class={FIELD} />
			</label>
			<label class="flex flex-col gap-1.5">
				<span class="font-body text-sm font-medium text-ink">{text['doc.upload.type']}</span>
				<select data-attach-type bind:value={type} class={FIELD}>
					{#each DOCUMENT_TYPES as option (option)}
						<option value={option}>{text[`doc.type.${option}`]}</option>
					{/each}
				</select>
			</label>
		</div>
		{#if error}<p data-attach-error role="alert" class="m-0 font-body text-sm font-medium text-ink">{error}</p>{/if}
		<div class="flex justify-end gap-3 border-t border-line pt-4">
			<button type="button" data-attach-cancel onclick={() => (open = false)} class="cursor-pointer rounded-lg border border-card-border bg-transparent px-4 py-2 font-body text-sm font-medium text-brand transition hover:bg-mist/60">{text['chat.attach.cancel']}</button>
			<button type="submit" data-attach-submit disabled={sending} class="cursor-pointer rounded-lg border-0 bg-brand px-5 py-2 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-50">{text['chat.send']}</button>
		</div>
	</form>
</dialog>
