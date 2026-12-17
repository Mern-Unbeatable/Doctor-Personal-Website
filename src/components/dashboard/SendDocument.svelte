<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { FileText } from '@lucide/svelte';
	import { sendPatientDocument } from '../../lib/api/api';
	import { setBackendUrl } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { DOCUMENT_TYPES, HEADER_BYTES, MAX_PREVIEW_BYTES, formatSize, inferType, matchesKind, newDocument, validateFile, type DocumentType } from '../../lib/portal/documents';
	import { putFile } from '../../lib/portal/file-store';
	import { PORTAL_PATIENT_PHONE } from '../../lib/portal/patient';
	import { addDoctorUpload, loadPortal, savePortal } from '../../lib/portal/store';
	import { PORTAL_EN } from '../../lib/portal/text';
	import { showToast } from '../../lib/ui/toast';

	interface Props {
		/** Set on the patients page, so a document is stored by the backend. */
		backendUrl?: string;
	}

	let { backendUrl = '' }: Props = $props();
	if (backendUrl) setBackendUrl(untrack(() => backendUrl));

	/**
	 * "Send document" on the Patients list: the doctor picks a file (a prescription, a report) for one patient, and it shows
	 * in that patient's dashboard under Documents. MOCK, like the rest of the patient dashboard: the file is kept in this
	 * browser (see lib/portal/store.ts), so the patient sees it when they sign in on the same browser. A server replaces
	 * that later. Only the connected patient (see lib/portal/patient.ts) has a button.
	 */
	const text = PORTAL_EN;
	const FIELD =
		'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20';

	let dialog = $state<HTMLDialogElement>();
	let patientName = $state('');
	let patientId = $state('');
	let patientPhone = $state(PORTAL_PATIENT_PHONE);
	/** Opened from the chat: the document shows in the chat as well. From the Patients list it goes to Documents only. */
	let inChat = $state(false);
	let chosen = $state<File | null>(null);
	let name = $state('');
	let type = $state<DocumentType>('prescription');
	let error = $state('');
	let sending = $state(false);

	function reset() {
		chosen = null;
		name = '';
		type = 'prescription';
		error = '';
		sending = false;
	}

	onMount(() => {
		function onClick(event: MouseEvent) {
			const button = (event.target as Element | null)?.closest<HTMLElement>('[data-send-document]');
			if (!button) return;
			reset();
			patientName = button.dataset.name ?? '';
			patientId = button.dataset.id ?? '';
			patientPhone = button.dataset.phone ?? PORTAL_PATIENT_PHONE;
			inChat = button.dataset.inChat !== undefined;
			dialog?.showModal();
		}
		document.addEventListener('click', onClick);
		return () => document.removeEventListener('click', onClick);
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
		type = type === 'prescription' || !file.type.startsWith('image/') ? type : inferType(file);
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
			error = 'Choose a file to send.';
			return;
		}
		sending = true;
		const file = chosen;
		const now = Date.now();
		if (patientId && backendUrl) {
			try {
				const saved = await sendPatientDocument(patientId, file, name.trim() || file.name, text[`doc.type.${type}`]);
				if (inChat && saved?.id) {
					const sentAt = Date.parse(saved.uploadedAt);
					const doc = { ...newDocument({ name: saved.name || name, type, file: { name: file.name, type: file.type, size: file.size }, patient: patientPhone, from: 'doctor' }, Number.isNaN(sentAt) ? now : sentAt), id: saved.id };
					savePortal(localStorage, addDoctorUpload(loadPortal(localStorage), doc, doc.uploadedAt, { inChat: true }));
				}
				window.dispatchEvent(new CustomEvent('patient-documents-changed', { detail: { patientId } }));
				showToast(`Sent "${saved.name || name.trim() || file.name}" to ${patientName}.`);
				dialog?.close();
				reset();
				return;
			} catch (caught) {
				const missing = isApiError(caught) && (caught.status === 0 || caught.status === 404);
				if (!missing) {
					sending = false;
					error = isApiError(caught) && caught.message ? caught.message : 'The document was not sent.';
					return;
				}
			}
		}
		const dataUrl = await readAsDataUrl(file);
		const doc = newDocument({ name, type, file: { name: file.name, type: file.type, size: file.size }, patient: patientPhone, dataUrl, from: 'doctor' }, now);
		if (!dataUrl) await putFile(doc.id, file);
		savePortal(localStorage, addDoctorUpload(loadPortal(localStorage), doc, now, { inChat }));
		showToast(`Sent "${doc.name}" to ${patientName}.`);
		dialog?.close();
		reset();
	}
</script>

<dialog
	bind:this={dialog}
	data-send-dialog
	aria-labelledby="send-document-title"
	class="m-auto w-[min(92vw,30rem)] rounded-3xl border-0 bg-surface p-0 text-ink shadow-[0_24px_60px_rgb(20_20_20/0.3)] backdrop:bg-ink/50 backdrop:backdrop-blur-[2px]"
>
	<form data-send-form onsubmit={submit} novalidate class="flex flex-col gap-4 p-6">
		<div class="flex flex-col gap-1">
			<h2 id="send-document-title" class="m-0 font-display text-xl font-semibold">Send document</h2>
			<p data-send-patient class="m-0 text-sm text-muted">To {patientName}. They see it in their dashboard under Documents.</p>
		</div>
		<label class={['flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center font-body text-sm text-ink transition hover:bg-mist/40', chosen ? 'border-brand bg-mist/60' : 'border-card-border/70 bg-mist-light/30']}>
			{#if chosen}
				<FileText class="size-6 text-brand" aria-hidden="true" />
				<span data-send-chosen class="max-w-full wrap-break-word font-medium text-ink">{chosen.name}</span>
				<span class="text-xs text-muted">{formatSize(chosen.size)} · Change file</span>
			{:else}
				<span class="font-medium text-brand underline underline-offset-2">Choose a file</span>
				<span class="text-xs text-muted">{text['doc.upload.hint']}</span>
			{/if}
			<input data-send-file type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" onchange={(event) => choose(event.currentTarget.files?.[0])} class="sr-only" />
		</label>
		<label class="flex flex-col gap-1.5">
			<span class="font-body text-sm font-medium text-ink">Name of the document</span>
			<input data-send-name bind:value={name} autocomplete="off" placeholder="Prescription, 12 November" class={FIELD} />
		</label>
		<label class="flex flex-col gap-1.5">
			<span class="font-body text-sm font-medium text-ink">Kind</span>
			<select data-send-type bind:value={type} class={FIELD}>
				{#each DOCUMENT_TYPES as option (option)}
					<option value={option}>{text[`doc.type.${option}`]}</option>
				{/each}
			</select>
		</label>
		{#if error}<p data-send-error role="alert" class="m-0 font-body text-sm font-medium text-ink">{error}</p>{/if}
		<div class="flex justify-end gap-3 border-t border-line pt-4">
			<button type="button" data-send-cancel onclick={() => dialog?.close()} class="cursor-pointer rounded-lg border border-card-border bg-transparent px-4 py-2 font-body text-sm font-medium text-brand transition hover:bg-mist/60">Cancel</button>
			<button type="submit" data-send-submit disabled={sending} class="cursor-pointer rounded-lg border-0 bg-brand px-5 py-2 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-50">Send</button>
		</div>
	</form>
</dialog>
