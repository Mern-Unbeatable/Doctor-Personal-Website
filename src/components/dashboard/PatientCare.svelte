<script lang="ts">
	import { onDestroy, tick, untrack } from 'svelte';
	import DocumentsPanel from '../portal/DocumentsPanel.svelte';
	import PatientList from './PatientList.svelte';
	import { deletePatientDocument, listPatientDocuments, listPatients, readPatientDocumentDownload, readPatientDocumentFile } from '../../lib/api/api';
	import { setBackendUrl } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { careListQuery, type CareFilter, type CarePatient } from '../../lib/dashboard/care';
	import { toCarePatient } from '../../lib/patients/convert';
	import { toCareDocument } from '../../lib/patients/documents';
	import { isPortalPatient } from '../../lib/portal/patient';
	import type { PatientDocument } from '../../lib/portal/documents';
	import { PORTAL_EN } from '../../lib/portal/text';

	/**
	 * The doctor's and the compounder's view of their patients: the offline and online lists, and the documents patients
	 * upload (with on-demand lazy preview and download). A click on a patient's card shows only that patient's documents.
	 */
	interface Props {
		patients: readonly CarePatient[];
		/** The name of a patient opens the record. */
		canOpen: boolean;
		/** Whether this signed-in person may delete documents. */
		canDeleteDocument?: boolean;
		/** Whether this signed-in person may send documents from Patient Care. */
		canSendDocument?: boolean;
		/** Set, the document list, view and download come from the documents API. */
		backendUrl?: string;
	}

	let { patients, canOpen, canDeleteDocument = true, canSendDocument = false, backendUrl = '' }: Props = $props();
	if (backendUrl) setBackendUrl(untrack(() => backendUrl));

	const initialPatients = untrack(() => [...patients]);
	let filter = $state<CareFilter>('all');
	let query = $state('');
	let listed = $state<CarePatient[]>(initialPatients);
	let counts = $state({
		all: initialPatients.length,
		offline: initialPatients.filter((patient) => patient.visitType === 'offline').length,
		online: initialPatients.filter((patient) => patient.visitType === 'online').length,
	});
	let hasQueriedPatients = false;

	const OPEN_DOCUMENT_PARAM = 'doc';

	// A link from a notification or a chat opens that document at once.
	let previewId = $state<string | null>(new URLSearchParams(window.location.search).get(OPEN_DOCUMENT_PARAM));
	/** The patient whose documents are shown; nobody chosen shows everyone's. */
	let selectedId = $state<string | null>(null);
	let documentsArea = $state<HTMLElement>();

	$effect(() => {
		if (backendUrl) return;
		listed = [...patients];
	});

	// Avoid a redundant GET /api/patients on initial mount when SSR already loaded the list.
	$effect(() => {
		if (!backendUrl) return;
		const asked = careListQuery(filter, query);
		const isDefault = filter === 'all' && query.trim() === '';
		if (isDefault && !hasQueriedPatients && initialPatients.length > 0) return;
		hasQueriedPatients = true;
		let cancelled = false;
		const timer = window.setTimeout(() => {
			void listPatients(asked)
				.then((list) => {
					if (cancelled) return;
					listed = (list.items ?? []).map((record) => ({
						...toCarePatient(record),
						hasAccount: Boolean(record.userId) || isPortalPatient(record.phone ?? ''),
					}));
					if (selectedId && !listed.some((patient) => patient.id === selectedId)) selectedId = null;
				})
				.catch(() => undefined);
		}, query.trim() ? 300 : 0);
		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	});

	// SSR already gives exact totals when the clinic has fewer than 50 patients; only hit count endpoints if SSR hit a page cap or came back empty.
	$effect(() => {
		if (!backendUrl || (initialPatients.length > 0 && initialPatients.length < 50)) return;
		let cancelled = false;
		void Promise.all([listPatients({ limit: 1 }), listPatients({ consultationType: 'OFFLINE', limit: 1 }), listPatients({ consultationType: 'ONLINE', limit: 1 })])
			.then(([all, offline, online]) => {
				if (!cancelled) counts = { all: all.total ?? 0, offline: offline.total ?? 0, online: online.total ?? 0 };
			})
			.catch(() => undefined);
		return () => {
			cancelled = true;
		};
	});

	const selected = $derived(listed.find((patient) => patient.id === selectedId));
	const sendTarget = $derived(
		canSendDocument && selected?.hasAccount ? { id: selected.id, name: selected.name, phone: selected.phone } : null,
	);

	let remote = $state<PatientDocument[]>([]);
	let docsLoading = $state(Boolean(untrack(() => backendUrl)));
	let docsError = $state('');
	let previewLoading = $state(false);
	/** Cached object URLs for documents the user actually opened via View (lazy-loaded on demand). */
	const blobCache = new Map<string, string>();
	/** Bumped when a document is sent or retried, so the list reads the API again. */
	let documentsTick = $state(0);

	$effect(() => {
		const onDocuments = () => (documentsTick += 1);
		window.addEventListener('patient-documents-changed', onDocuments);
		return () => window.removeEventListener('patient-documents-changed', onDocuments);
	});

	// Fetch only document metadata (0 binary /file downloads until the doctor clicks View).
	$effect(() => {
		if (!backendUrl) return;
		void documentsTick;
		const targets = selected ? [selected] : [...listed];
		if (targets.length === 0) {
			remote = [];
			docsLoading = false;
			docsError = '';
			return;
		}
		let cancelled = false;
		docsLoading = true;
		docsError = '';
		void (async () => {
			const groups = await Promise.all(
				targets.map(async (patient) => {
					try {
						const items = await listPatientDocuments(patient.id);
						return items.map((item) => {
							const doc = toCareDocument(item, patient.name, patient.phone);
							const cached = blobCache.get(doc.id);
							return cached ? { ...doc, dataUrl: cached } : doc;
						});
					} catch {
						return null;
					}
				}),
			);
			if (cancelled) return;
			docsLoading = false;
			const loaded = groups.filter((group): group is PatientDocument[] => group !== null);
			if (loaded.length === 0 && groups.length > 0) {
				docsError = 'Could not load documents right now.';
				return;
			}
			remote = loaded.flat();
		})();
		return () => {
			cancelled = true;
		};
	});

	// Lazy-load the binary file ONLY for the single document currently opened in Preview (and cache it).
	$effect(() => {
		if (!backendUrl || !previewId) {
			previewLoading = false;
			return;
		}
		const targetId = previewId;
		const current = remote.find((item) => item.id === targetId);
		if (!current || current.dataUrl) {
			previewLoading = false;
			return;
		}
		const cached = blobCache.get(targetId);
		if (cached) {
			remote = remote.map((item) => (item.id === targetId ? { ...item, dataUrl: cached } : item));
			previewLoading = false;
			return;
		}
		let cancelled = false;
		previewLoading = true;
		void (async () => {
			let blob: Blob | null = null;
			try {
				blob = await readPatientDocumentFile(targetId);
			} catch {
				try {
					blob = await readPatientDocumentDownload(targetId);
				} catch {
					blob = null;
				}
			}
			if (cancelled) return;
			previewLoading = false;
			if (!blob) return;
			const url = URL.createObjectURL(blob);
			blobCache.set(targetId, url);
			remote = remote.map((item) => (item.id === targetId ? { ...item, dataUrl: url } : item));
		})();
		return () => {
			cancelled = true;
		};
	});

	onDestroy(() => {
		for (const url of blobCache.values()) URL.revokeObjectURL(url);
		blobCache.clear();
	});

	const documents = $derived(remote);
	const text = $derived(
		selected
			? { ...PORTAL_EN, 'doc.list.title': `${selected.name}'s documents`, 'doc.list.empty': `${selected.name} has no documents yet.` }
			: PORTAL_EN,
	);

	async function downloadDocument(doc: PatientDocument) {
		try {
			const blob = await readPatientDocumentDownload(doc.id);
			const url = URL.createObjectURL(blob);
			const link = document.createElement('a');
			link.href = url;
			link.download = doc.fileName || doc.name;
			document.body.appendChild(link);
			link.click();
			link.remove();
			URL.revokeObjectURL(url);
		} catch (caught) {
			const detail = isApiError(caught) && caught.message ? caught.message : 'The document was not downloaded.';
			window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message: 'Download failed', kind: 'error', detail } }));
		}
	}

	async function removeDocument(id: string) {
		await deletePatientDocument(id);
		const cached = blobCache.get(id);
		if (cached) {
			URL.revokeObjectURL(cached);
			blobCache.delete(id);
		}
		remote = remote.filter((doc) => doc.id !== id);
	}

	async function select(id: string | null) {
		selectedId = id;
		previewId = null;
		if (!id) return;
		await tick();
		const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		documentsArea?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
	}
</script>

<div data-patient-care class="flex min-w-0 flex-col gap-6">
	<PatientList
		patients={backendUrl ? listed : patients}
		openHref={canOpen ? (id) => `/dashboard/patients/${encodeURIComponent(id)}` : undefined}
		{selectedId}
		onSelect={select}
		filtered={Boolean(backendUrl)}
		counts={backendUrl ? counts : undefined}
		onFilter={backendUrl ? (next) => (filter = next) : undefined}
		onSearch={backendUrl ? (value) => (query = value) : undefined}
	/>

	<div bind:this={documentsArea} data-care-documents data-for={selectedId ?? 'everyone'} class="flex min-w-0 scroll-mt-6 flex-col gap-5">
		<DocumentsPanel
			{text}
			{documents}
			mode="doctor"
			{previewId}
			loading={docsLoading}
			loadError={docsError}
			onRetry={() => (documentsTick += 1)}
			{previewLoading}
			filterable
			{sendTarget}
			onPreview={(id) => (previewId = id)}
			onDownload={backendUrl ? downloadDocument : undefined}
			onDelete={backendUrl && canDeleteDocument ? removeDocument : undefined}
			onShowAll={selected ? () => select(null) : undefined}
		/>
	</div>
</div>
