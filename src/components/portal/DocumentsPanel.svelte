<script lang="ts">
	import { portalDateFormat } from '../../lib/portal/date-format';
	import { tick, untrack } from 'svelte';
	import { DOCUMENT_TYPES, HEADER_BYTES, MAX_PREVIEW_BYTES, canPreview, matchesKind, formatSize, inferType, newDocument, sortNewest, validateFile, type DocumentType, type FileCheck, type PatientDocument } from '../../lib/portal/documents';
	import { fillTemplate } from '../../lib/auth-ui/format';
	import { deleteFile, getFile, putFile } from '../../lib/portal/file-store';
	import type { PortalText } from '../../lib/portal/text';
	import ConfirmModal from '../ui/ConfirmModal.svelte';
	import { isSampleDocument, sampleFileUrl } from '../../lib/portal/sample-file';
	import type { DocumentChanges } from '../../lib/portal/store';
	import { filterDocuments, type DocumentKindFilter } from '../../lib/dashboard/care';
	import { isApiError } from '../../lib/api/client';
	import { showToast } from '../../lib/ui/toast';

	interface Props {
		text: PortalText;
		documents: readonly PatientDocument[];
		/** Who is uploading: the patient's phone number. Only used in patient mode. */
		patient?: string;
		/** `patient` can upload; `doctor` can only look. */
		mode: 'patient' | 'doctor';
		/** The document shown in the preview box, if any. */
		previewId?: string | null;
		/** True while the document list is loading from the backend. */
		loading?: boolean;
		/** Shown with a retry button when loading documents fails. */
		loadError?: string;
		onRetry?: () => void;
		/** True while the previewed document's binary is being lazy-loaded on demand. */
		previewLoading?: boolean;
		/** Shows instant search and kind filter controls above the document list. */
		filterable?: boolean;
		/** Optional target for a direct "Send document" button in the list header. */
		sendTarget?: { id: string; name: string; phone: string } | null;
		onUpload?: (doc: PatientDocument, file: File) => void | Promise<void | string>;
		/** Only the patient or an authorized doctor/staff member can delete. */
		onDelete?: (id: string) => void;
		/** Only the patient can change a document: its name, its kind, or the file itself. */
		onUpdate?: (id: string, changes: DocumentChanges) => void;
		onPreview?: (id: string | null) => void;
		/** Given, Download is shown even before the file is in the browser, and this fetches it. */
		onDownload?: (doc: PatientDocument) => void;
		/** Given, a "Show all documents" button sits at the right of the list heading (the doctor looking at one patient). */
		onShowAll?: () => void;
	}

	let {
		text,
		documents,
		patient = '',
		mode,
		previewId = null,
		loading = false,
		loadError = '',
		onRetry,
		previewLoading = false,
		filterable = false,
		sendTarget = null,
		onUpload,
		onDelete,
		onUpdate,
		onPreview,
		onDownload,
		onShowAll,
	}: Props = $props();

	const FIELD =
		'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20';
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-3 py-1.5 font-body text-sm font-medium text-brand no-underline transition hover:bg-mist/60';
	const PRIMARY_SMALL = 'cursor-pointer rounded-lg border-0 bg-brand px-3 py-1.5 font-body text-sm font-medium text-surface no-underline transition hover:bg-feature';
	const DANGER = 'cursor-pointer rounded-lg border border-red-300 bg-transparent px-3 py-1.5 font-body text-sm font-medium text-red-700 no-underline transition hover:bg-red-50';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature';

	let chosen = $state<File | null>(null);
	let name = $state('');
	let type = $state<DocumentType>('document');
	let error = $state('');
	let success = $state(false);
	let dragging = $state(false);
	/** The document that is asking "are you sure?" before it goes. */
	let deletingId = $state<string | null>(null);
	let askOpen = $state(false);
	let deleted = $state(false);

	async function confirmDelete(id: string) {
		try {
			await onDelete?.(id);
		} catch {
			deletingId = null;
			showToast('The document was not deleted.');
			return;
		}
		if (previewId === id) onPreview?.(null);
		void deleteFile(id);
		forget(id);
		deletingId = null;
		deleted = true;
		showToast(text['doc.deleted']);
	}

	/** Bigger files are kept as files; each one opens from a temporary address made from the stored copy. */
	let fileUrls = $state<Record<string, string>>({});
	const asked = new Set<string>();
	/** The example documents have no file of their own; a small PDF is made for them. */
	const withUrl = (doc: PatientDocument): PatientDocument => ({ ...doc, dataUrl: doc.dataUrl ?? fileUrls[doc.id] ?? (isSampleDocument(doc) ? sampleFileUrl(doc) : undefined) });

	function forget(id: string) {
		const url = fileUrls[id];
		if (url) URL.revokeObjectURL(url);
		const { [id]: _gone, ...rest } = fileUrls;
		fileUrls = rest;
		asked.delete(id);
	}

	$effect(() => {
		for (const doc of documents) {
			if (doc.dataUrl || asked.has(doc.id)) continue;
			asked.add(doc.id);
			void getFile(doc.id).then((file) => {
				if (file) fileUrls = { ...fileUrls, [doc.id]: URL.createObjectURL(file) };
			});
		}
	});

	let docSearch = $state('');
	let docKind = $state<DocumentKindFilter>('');

	const sorted = $derived(sortNewest(documents).map(withUrl));
	const displayed = $derived(filterable ? filterDocuments(sorted, docSearch, docKind) : sorted);
	const deletingDoc = $derived(sorted.find((doc) => doc.id === deletingId));
	const previewed = $derived(sorted.find((doc) => doc.id === previewId));
	const dateFormat = $derived(portalDateFormat(text['portal.dateLocale']));

	const problemText = (check: Extract<FileCheck, { ok: false }>) => text[`doc.error.${check.reason}`];

	/** The file must really be what it says: a PDF that opens, a picture that opens. */
	async function looksReal(file: File): Promise<boolean> {
		try {
			return matchesKind(new Uint8Array(await file.slice(0, HEADER_BYTES).arrayBuffer()), file.type);
		} catch {
			return false;
		}
	}

	/** Why a file cannot be used, in words; empty when it can. */
	async function problemWith(file: File): Promise<string> {
		const check = validateFile(file);
		const problem: FileCheck = check.ok && !(await looksReal(file)) ? { ok: false, reason: 'damaged' } : check;
		return problem.ok ? '' : problemText(problem);
	}

	async function choose(file: File | undefined) {
		success = false;
		if (!file) return;
		const problem = await problemWith(file);
		if (problem) {
			chosen = null;
			error = problem;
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
		if (!dataUrl) {
			await putFile(doc.id, file);
			fileUrls = { ...fileUrls, [doc.id]: URL.createObjectURL(file) };
			asked.add(doc.id);
		}
		let opened: void | string;
		try {
			opened = await onUpload?.(doc, file);
		} catch (caught) {
			error = isApiError(caught) && caught.message ? caught.message : text['doc.upload.failed'];
			return;
		}
		onPreview?.(opened || doc.id);
		chosen = null;
		name = '';
		error = '';
		success = true;
		showToast(text['doc.upload.success']);
	}

	/** The document being updated, and what the form holds so far. */
	let editingId = $state<string | null>(null);
	let editName = $state('');
	let editType = $state<DocumentType>('document');
	let editFile = $state<File | null>(null);
	let editError = $state('');
	let updated = $state(false);

	function startEdit(doc: PatientDocument) {
		editingId = doc.id;
		editName = doc.name;
		editType = doc.type;
		editFile = null;
		editError = '';
		updated = false;
	}

	async function pickEditFile(file: File | undefined) {
		if (!file) return;
		const problem = await problemWith(file);
		editError = problem;
		editFile = problem ? null : file;
	}

	async function saveEdit(event: SubmitEvent) {
		event.preventDefault();
		const id = editingId;
		const name = editName.trim();
		if (!id) return;
		if (!name) {
			editError = text['doc.update.noName'];
			return;
		}
		const changes: DocumentChanges = { name, type: editType };
		if (editFile) {
			const file = editFile;
			const dataUrl = await readAsDataUrl(file);
			Object.assign(changes, { fileName: file.name, mime: file.type, size: file.size, uploadedAt: Date.now(), dataUrl });
			forget(id);
			if (dataUrl) void deleteFile(id);
			else {
				await putFile(id, file);
				fileUrls = { ...fileUrls, [id]: URL.createObjectURL(file) };
				asked.add(id);
			}
		}
		onUpdate?.(id, changes);
		editingId = null;
		updated = true;
		showToast(text['doc.update.done']);
	}

	const ZOOM_STEPS = [50, 75, 100, 125, 150, 200];
	const DEFAULT_ZOOM = 100;
	let zoom = $state(DEFAULT_ZOOM);
	let viewOpen = false;

	/** The built-in PDF toolbar is hidden: the viewer has its own header, zoom and Download. */
	const pdfAddress = (doc: PatientDocument) => `${doc.dataUrl}#toolbar=0&navpanes=0&scrollbar=1&zoom=${zoom}`;
	const stepZoom = (direction: 1 | -1) => {
		const next = ZOOM_STEPS[ZOOM_STEPS.indexOf(zoom) + direction];
		if (next) zoom = next;
	};

	// The full-page view: the page behind does not scroll, and the browser Back button closes it.
	$effect(() => {
		if (!previewed) {
			viewOpen = false;
			return;
		}
		zoom = DEFAULT_ZOOM;
		const before = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		if (!viewOpen) history.pushState({ documentView: true }, '');
		viewOpen = true;
		return () => (document.body.style.overflow = before);
	});

	// The document that was open last is marked in the list, and the list scrolls to it when the view closes, so the
	// reader lands where they were and can tell which one it was.
	let lastViewed = $state<string | null>(null);
	let wasViewing = false;
	$effect(() => {
		if (previewed) {
			lastViewed = previewed.id;
			wasViewing = true;
			return;
		}
		if (!wasViewing) return;
		wasViewing = false;
		const id = untrack(() => lastViewed);
		void tick().then(() => requestAnimationFrame(() => document.querySelector(`[data-document-row][data-id="${CSS.escape(id ?? '')}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })));
	});

	/** Close goes one step back in the history when the view added a step, so Back and Close agree. */
	function closeView() {
		if (history.state?.documentView) history.back();
		else onPreview?.(null);
	}

	function onKey(event: KeyboardEvent) {
		if (event.key === 'Escape' && previewed) closeView();
	}

	function onBack() {
		if (previewed) onPreview?.(null);
	}

	function onDrop(event: DragEvent) {
		event.preventDefault();
		dragging = false;
		choose(event.dataTransfer?.files?.[0]);
	}
</script>

<svelte:window onkeydown={onKey} onpopstate={onBack} />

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
				<p data-upload-chosen class="m-0 wrap-break-word font-body text-sm text-ink">{fillTemplate(text['doc.upload.chosen'], { name: chosen.name })} ({formatSize(chosen.size, text['portal.dateLocale'])})</p>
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
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2 class="m-0 font-display text-lg font-semibold text-ink">{text['doc.list.title']}</h2>
			<div class="flex flex-wrap items-center gap-2">
				{#if sendTarget}
					<button
						type="button"
						data-send-document
						data-id={sendTarget.id}
						data-name={sendTarget.name}
						data-phone={sendTarget.phone}
						class={PRIMARY_SMALL}
					>Send document</button>
				{/if}
				{#if onShowAll}
					<button type="button" data-care-show-all onclick={onShowAll} class={BUTTON}>Show all documents</button>
				{/if}
			</div>
		</div>
		{#if filterable && sorted.length > 0}
			<div class="flex flex-wrap items-center gap-3">
				<input
					type="search"
					data-doc-search
					bind:value={docSearch}
					placeholder="Search documents"
					aria-label="Search documents"
					class="w-full max-w-xs rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2 font-body text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20"
				/>
				<select
					data-doc-filter
					bind:value={docKind}
					aria-label="Document type"
					class="rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2 font-body text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
				>
					<option value="">All types</option>
					{#each DOCUMENT_TYPES as option (option)}
						<option value={option}>{text[`doc.type.${option}`]}</option>
					{/each}
				</select>
			</div>
		{/if}
		{#if updated}<p data-doc-updated role="status" class="m-0 font-body text-sm font-medium text-brand">{text['doc.update.done']}</p>{/if}
		{#if deleted}<p data-doc-deleted role="status" class="m-0 font-body text-sm font-medium text-brand">{text['doc.deleted']}</p>{/if}
		{#if loading && sorted.length === 0}
			<ul class="m-0 grid list-none gap-3 p-0" aria-hidden="true" data-doc-loading>
				{#each [0, 1] as placeholder (placeholder)}<li class="h-20 animate-pulse rounded-2xl border border-card-border/40 bg-mist-light/40"></li>{/each}
			</ul>
		{:else if loadError && sorted.length === 0}
			<div role="alert" data-doc-load-error class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 bg-surface/70 p-5">
				<p class="m-0 font-body text-sm font-medium text-ink">{loadError}</p>
				{#if onRetry}<button type="button" onclick={onRetry} class={BUTTON}>Try again</button>{/if}
			</div>
		{:else}
		<ul class="m-0 grid list-none gap-3 p-0">
			{#each displayed as doc (doc.id)}
				<li data-document-row data-id={doc.id} data-recent={doc.id === lastViewed ? "" : undefined} class={["grid min-w-0 gap-3 rounded-2xl border p-4 transition-colors sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center", doc.id === lastViewed ? "border-brand/70 bg-mist ring-2 ring-brand/25 [&_.text-muted]:text-ink" : "border-card-border/40 bg-surface/70"]}>
					<div class="flex min-w-0 flex-col gap-1">
						<span class="wrap-break-word font-display text-base font-semibold text-ink">{doc.name}</span>
						<span class="font-body text-sm text-muted">
							<span data-doc-type>{text[`doc.type.${doc.type}`]}</span>
							&middot; {formatSize(doc.size, text['portal.dateLocale'])} &middot; {fillTemplate(text['doc.uploadedOn'], { date: dateFormat.format(doc.uploadedAt) })}
						</span>
						{#if mode === 'doctor'}<span data-doc-owner class="wrap-break-word font-body text-sm text-muted">{fillTemplate(doc.from === 'doctor' ? text['doc.sentTo'] : text['doc.by'], { patient: doc.patient })}</span>{:else if doc.from === 'doctor'}<span data-doc-owner class="wrap-break-word font-body text-sm text-muted">{fillTemplate(text['doc.fromDoctor'], { doctor: text['call.doctor'] })}</span>{/if}
					</div>
					<div class="flex flex-wrap gap-2">
						{#if mode === 'patient' && onUpdate && doc.from !== 'doctor'}
							<button type="button" data-doc-update aria-expanded={editingId === doc.id} onclick={() => (editingId === doc.id ? (editingId = null) : startEdit(doc))} class={BUTTON}>{text['doc.update']}</button>
						{/if}
						<button type="button" data-doc-view onclick={() => onPreview?.(previewId === doc.id ? null : doc.id)} aria-expanded={previewId === doc.id} class={BUTTON}>{text['doc.view']}</button>
						{#if doc.dataUrl}
							<a data-doc-download href={doc.dataUrl} download={doc.fileName} class={BUTTON}>{text['doc.download']}</a>
						{:else if onDownload}
							<button type="button" data-doc-download onclick={() => onDownload(doc)} class={BUTTON}>{text['doc.download']}</button>
						{/if}
						{#if onDelete && (mode === 'doctor' || doc.from !== 'doctor')}
							<button type="button" data-doc-delete onclick={() => ((deletingId = doc.id), (deleted = false), (askOpen = true))} class={DANGER}>{text['doc.delete']}</button>
						{/if}
					</div>
					{#if editingId === doc.id}
						<form data-doc-edit onsubmit={saveEdit} novalidate class="flex flex-col gap-4 rounded-xl border border-card-border/50 bg-mist/40 p-4 sm:col-span-2">
							<h3 class="m-0 font-display text-base font-semibold text-ink">{text['doc.update.title']}</h3>
							<div class="grid gap-4 md:grid-cols-2">
								<label class="flex flex-col gap-1.5">
									<span class="font-body text-sm font-medium text-ink">{text['doc.upload.name']}</span>
									<input data-doc-edit-name bind:value={editName} autocomplete="off" class={FIELD} />
								</label>
								<label class="flex flex-col gap-1.5">
									<span class="font-body text-sm font-medium text-ink">{text['doc.upload.type']}</span>
									<select data-doc-edit-type bind:value={editType} class={FIELD}>
										{#each DOCUMENT_TYPES as option (option)}
											<option value={option}>{text[`doc.type.${option}`]}</option>
										{/each}
									</select>
								</label>
							</div>
							<div class="flex flex-col gap-1.5">
								<span class="font-body text-sm font-medium text-ink">{text['doc.update.file']}</span>
								<label class="flex flex-wrap items-center gap-3 font-body text-sm text-muted">
									<span class={BUTTON}>{text['doc.upload.browse']}</span>
									<span data-doc-edit-chosen class="min-w-0 wrap-break-word">{editFile ? `${fillTemplate(text['doc.upload.chosen'], { name: editFile.name })} (${formatSize(editFile.size, text['portal.dateLocale'])})` : fillTemplate(text['doc.update.keep'], { file: doc.fileName })}</span>
									<input data-doc-edit-file type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" onchange={(event) => pickEditFile(event.currentTarget.files?.[0])} class="sr-only" />
								</label>
							</div>
							{#if editError}<p data-doc-edit-error role="alert" class="m-0 font-body text-sm font-medium text-ink">{editError}</p>{/if}
							<div class="flex flex-wrap gap-2">
								<button type="submit" data-doc-edit-save class={PRIMARY}>{text['doc.update.save']}</button>
								<button type="button" data-doc-edit-cancel onclick={() => (editingId = null)} class={BUTTON}>{text['doc.update.cancel']}</button>
							</div>
						</form>
					{/if}
				</li>
			{:else}
				<li class="rounded-2xl border border-card-border/40 p-6 text-center font-body text-sm text-muted">
					{sorted.length > 0 ? 'No documents match.' : text['doc.list.empty']}
				</li>
			{/each}
		</ul>
		{/if}
	</section>

	<ConfirmModal
		name="document"
		bind:open={askOpen}
		title={text['doc.delete.title']}
		message={fillTemplate(text['doc.delete.message'], { name: deletingDoc?.name ?? '' })}
		confirmLabel={text['doc.delete.confirm']}
		cancelLabel={text['doc.delete.cancel']}
		onconfirm={() => deletingId && confirmDelete(deletingId)}
		oncancel={() => (deletingId = null)}
	/>

	{#if previewed}
		<div data-doc-preview role="dialog" aria-modal="true" aria-label={fillTemplate(text['doc.preview'], { name: previewed.name })} class="fixed inset-0 z-50 flex flex-col bg-ink">
			<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-surface px-4 py-2.5 shadow-sm xs:px-5">
				<div class="flex min-w-0 flex-col leading-tight">
					<h3 data-doc-preview-title class="m-0 truncate font-display text-base font-semibold text-ink">{previewed.name}</h3>
					<span class="font-body text-xs text-muted">{text[`doc.type.${previewed.type}`]} &middot; {formatSize(previewed.size, text['portal.dateLocale'])} &middot; {dateFormat.format(previewed.uploadedAt)}</span>
				</div>
				<div class="flex flex-wrap items-center gap-2">
					{#if canPreview(previewed)}
						<div data-doc-zoom class="flex items-center gap-1" role="group" aria-label={text['doc.zoom']}>
							<button type="button" data-doc-zoom-out aria-label={text['doc.zoomOut']} disabled={zoom === ZOOM_STEPS[0]} onclick={() => stepZoom(-1)} class={BUTTON}>&minus;</button>
							<span data-doc-zoom-level class="min-w-12 text-center font-body text-sm text-ink">{zoom}%</span>
							<button type="button" data-doc-zoom-in aria-label={text['doc.zoomIn']} disabled={zoom === ZOOM_STEPS[ZOOM_STEPS.length - 1]} onclick={() => stepZoom(1)} class={BUTTON}>+</button>
						</div>
					{/if}
					{#if previewed.dataUrl}<a data-doc-preview-download href={previewed.dataUrl} download={previewed.fileName} class={PRIMARY_SMALL}>{text['doc.download']}</a>{:else if onDownload}<button type="button" data-doc-preview-download onclick={() => onDownload(previewed)} class={PRIMARY_SMALL}>{text['doc.download']}</button>{/if}
					<button type="button" data-doc-preview-close onclick={closeView} class={BUTTON}>{text['doc.close']}</button>
				</div>
			</div>
			<div class="flex min-h-0 flex-1 items-start justify-center overflow-auto">
				{#if previewLoading && !previewed.dataUrl}
					<p data-doc-preview-loading class="m-auto p-6 font-body text-sm text-surface">Loading preview...</p>
				{:else if canPreview(previewed) && previewed.mime.startsWith('image/')}
					<img src={previewed.dataUrl} alt={previewed.name} style={`width: ${zoom}%`} class="m-auto max-w-none object-contain" />
				{:else if canPreview(previewed)}
					{#key zoom}
						<object data={pdfAddress(previewed)} type={previewed.mime} aria-label={previewed.name} class="size-full bg-ink">
							<a href={previewed.dataUrl} download={previewed.fileName} class="text-surface">{text['doc.download']}</a>
						</object>
					{/key}
				{:else}
					<p class="m-auto p-6 font-body text-sm text-surface">{text['doc.noPreview']}</p>
				{/if}
			</div>
		</div>
	{/if}
</div>
