<script lang="ts">
	import { tick } from 'svelte';
	import { DOCUMENT_TYPES, MAX_PREVIEW_BYTES, canPreview, formatSize, inferType, newDocument, sortNewest, validateFile, type DocumentType, type FileCheck, type PatientDocument } from '../../lib/portal/documents';
	import { fillTemplate } from '../../lib/auth-ui/format';
	import type { PortalText } from '../../lib/portal/text';

	interface Props {
		text: PortalText;
		documents: readonly PatientDocument[];
		/** Who is uploading: the patient's phone number. Only used in patient mode. */
		patient?: string;
		/** `patient` can upload; `doctor` can only look. */
		mode: 'patient' | 'doctor';
		/** The document shown in the preview box, if any. */
		previewId?: string | null;
		onUpload?: (doc: PatientDocument) => void;
		onPreview?: (id: string | null) => void;
	}

	let { text, documents, patient = '', mode, previewId = null, onUpload, onPreview }: Props = $props();

	const FIELD =
		'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20';
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-3 py-1.5 font-body text-sm font-medium text-brand no-underline transition hover:bg-mist/60';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature';

	let chosen = $state<File | null>(null);
	let name = $state('');
	let type = $state<DocumentType>('document');
	let error = $state('');
	let success = $state(false);
	let dragging = $state(false);

	/** Files too big to keep in the browser's storage still open this visit, from a temporary address. */
	const liveUrls = new Map<string, string>();
	const withUrl = (doc: PatientDocument): PatientDocument => ({ ...doc, dataUrl: doc.dataUrl ?? liveUrls.get(doc.id) });

	const sorted = $derived(sortNewest(documents).map(withUrl));
	const previewed = $derived(sorted.find((doc) => doc.id === previewId));
	const dateFormat = $derived(new Intl.DateTimeFormat(text['portal.dateLocale'], { dateStyle: 'medium', timeStyle: 'short' }));

	const problemText = (check: Extract<FileCheck, { ok: false }>) => text[`doc.error.${check.reason}`];

	function choose(file: File | undefined) {
		success = false;
		if (!file) return;
		const check = validateFile(file);
		if (!check.ok) {
			chosen = null;
			error = problemText(check);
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
		success = false;
		if (!chosen) {
			error = text['doc.error.noFile'];
			return;
		}
		const file = chosen;
		const dataUrl = await readAsDataUrl(file);
		const doc = newDocument({ name, type, file: { name: file.name, type: file.type, size: file.size }, patient, dataUrl }, Date.now());
		if (!dataUrl) liveUrls.set(doc.id, URL.createObjectURL(file));
		onUpload?.(doc);
		onPreview?.(doc.id);
		chosen = null;
		name = '';
		error = '';
		success = true;
		await tick();
		document.querySelector('[data-doc-preview]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
	}

	function onDrop(event: DragEvent) {
		event.preventDefault();
		dragging = false;
		choose(event.dataTransfer?.files?.[0]);
	}
</script>

<div class="flex min-w-0 flex-col gap-6">
	{#if mode === 'patient'}
		<form data-upload-zone onsubmit={submit} novalidate class="flex flex-col gap-4 rounded-2xl border border-card-border/40 bg-surface/70 p-4 xs:p-5">
			<h2 class="m-0 font-display text-lg font-semibold text-ink">{text['doc.upload.title']}</h2>
			<label
				ondragover={(event) => {
					event.preventDefault();
					dragging = true;
				}}
				ondragleave={() => (dragging = false)}
				ondrop={onDrop}
				class={[
					'flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 py-8 text-center font-body text-sm text-ink transition',
					dragging ? 'border-brand bg-mist/60' : 'border-card-border/70 bg-mist-light/30 hover:bg-mist/40',
				]}
			>
				<span>{text['doc.upload.drop']} <span class="font-medium text-brand underline underline-offset-2">{text['doc.upload.browse']}</span></span>
				<span class="text-xs text-muted">{text['doc.upload.hint']}</span>
				<input data-upload-input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" onchange={(event) => choose(event.currentTarget.files?.[0])} class="sr-only" />
			</label>
			{#if chosen}
				<p data-upload-chosen class="m-0 wrap-break-word font-body text-sm text-ink">{fillTemplate(text['doc.upload.chosen'], { name: chosen.name })} ({formatSize(chosen.size)})</p>
			{/if}
			<div class="grid gap-4 md:grid-cols-2">
				<label class="flex flex-col gap-1.5">
					<span class="font-body text-sm font-medium text-ink">{text['doc.upload.name']}</span>
					<input data-upload-name bind:value={name} autocomplete="off" class={FIELD} />
				</label>
				<label class="flex flex-col gap-1.5">
					<span class="font-body text-sm font-medium text-ink">{text['doc.upload.type']}</span>
					<select data-upload-type bind:value={type} class={FIELD}>
						{#each DOCUMENT_TYPES as option (option)}
							<option value={option}>{text[`doc.type.${option}`]}</option>
						{/each}
					</select>
				</label>
			</div>
			{#if error}<p data-upload-error role="alert" class="m-0 font-body text-sm font-medium text-ink">{error}</p>{/if}
			{#if success}<p data-upload-success role="status" class="m-0 font-body text-sm font-medium text-brand">{text['doc.upload.success']}</p>{/if}
			<div><button type="submit" data-upload-submit class={PRIMARY}>{text['doc.upload.submit']}</button></div>
		</form>
	{/if}

	<section class="flex min-w-0 flex-col gap-3" aria-label={text['doc.list.title']}>
		<h2 class="m-0 font-display text-lg font-semibold text-ink">{text['doc.list.title']}</h2>
		<ul class="m-0 grid list-none gap-3 p-0">
			{#each sorted as doc (doc.id)}
				<li data-document-row data-id={doc.id} class="grid min-w-0 gap-3 rounded-2xl border border-card-border/40 bg-surface/70 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
					<div class="flex min-w-0 flex-col gap-1">
						<span class="wrap-break-word font-display text-base font-semibold text-ink">{doc.name}</span>
						<span class="font-body text-sm text-muted">
							<span data-doc-type>{text[`doc.type.${doc.type}`]}</span>
							&middot; {formatSize(doc.size)} &middot; {fillTemplate(text['doc.uploadedOn'], { date: dateFormat.format(doc.uploadedAt) })}
						</span>
						{#if mode === 'doctor'}<span class="wrap-break-word font-body text-sm text-muted">{fillTemplate(text['doc.by'], { patient: doc.patient })}</span>{/if}
					</div>
					<div class="flex flex-wrap gap-2">
						<button type="button" data-doc-view onclick={() => onPreview?.(previewId === doc.id ? null : doc.id)} aria-expanded={previewId === doc.id} class={BUTTON}>{text['doc.view']}</button>
						{#if doc.dataUrl}
							<a data-doc-download href={doc.dataUrl} download={doc.fileName} class={BUTTON}>{text['doc.download']}</a>
						{/if}
					</div>
				</li>
			{:else}
				<li class="rounded-2xl border border-card-border/40 p-6 text-center font-body text-sm text-muted">{text['doc.list.empty']}</li>
			{/each}
		</ul>
	</section>

	{#if previewed}
		<section data-doc-preview aria-label={fillTemplate(text['doc.preview'], { name: previewed.name })} class="flex min-w-0 flex-col gap-3 rounded-2xl border border-card-border/40 bg-surface/70 p-4 xs:p-5">
			<div class="flex items-center justify-between gap-3">
				<h3 class="m-0 wrap-break-word font-display text-base font-semibold text-ink">{previewed.name}</h3>
				<button type="button" data-doc-preview-close onclick={() => onPreview?.(null)} class={BUTTON}>{text['doc.close']}</button>
			</div>
			{#if canPreview(previewed) && previewed.mime.startsWith('image/')}
				<img src={previewed.dataUrl} alt={previewed.name} class="max-h-96 w-full rounded-xl bg-mist/40 object-contain" />
			{:else if canPreview(previewed)}
				<object data={previewed.dataUrl} type={previewed.mime} aria-label={previewed.name} class="h-96 w-full rounded-xl bg-mist/40">
					<a href={previewed.dataUrl} download={previewed.fileName}>{text['doc.download']}</a>
				</object>
			{:else}
				<p class="m-0 font-body text-sm text-muted">{text['doc.noPreview']}</p>
			{/if}
		</section>
	{/if}
</div>
