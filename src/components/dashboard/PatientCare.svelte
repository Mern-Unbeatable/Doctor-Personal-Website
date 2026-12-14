<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import DocumentsPanel from '../portal/DocumentsPanel.svelte';
	import PatientList from './PatientList.svelte';
	import { deletePatientDocument, listPatientDocuments, listPatients, readPatientDocumentDownload, readPatientDocumentFile } from '../../lib/api/api';
	import { setBackendUrl } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { careListQuery, documentsOf, type CareFilter, type CarePatient } from '../../lib/dashboard/care';
	import { toCarePatient } from '../../lib/patients/convert';
	import { toCareDocument } from '../../lib/patients/documents';
	import type { PatientDocument } from '../../lib/portal/documents';
	import { loadPortal, type PortalData } from '../../lib/portal/store';
	import { PORTAL_EN } from '../../lib/portal/text';

	/**
	 * The doctor's and the compounder's view of their patients: the offline and online lists, and the documents patients
	 * upload (with a preview and a download). A click on a patient's card shows only that patient's documents. It reads
	 * the same sample data as the patient dashboard, which lives in this browser (see lib/portal/store.ts). Chats and
	 * calls are on the Messages page, and new-document notifications have their own page in the menu.
	 */
	interface Props {
		patients: readonly CarePatient[];
		/** The name of a patient opens the record. */
		canOpen: boolean;
		/** Set, the document list, view and download come from the documents API. */
		backendUrl?: string;
	}

	let { patients, canOpen, backendUrl = '' }: Props = $props();
	if (backendUrl) setBackendUrl(backendUrl);

	let filter = $state<CareFilter>('all');
	let query = $state('');
	let listed = $state<CarePatient[]>([...patients]);
	let counts = $state({
		all: patients.length,
		offline: patients.filter((patient) => patient.visitType === 'offline').length,
		online: patients.filter((patient) => patient.visitType === 'online').length,
	});

	const OPEN_DOCUMENT_PARAM = 'doc';

	let data = $state<PortalData>(loadPortal(localStorage));
	// A link from a notification or a chat opens that document at once.
	let previewId = $state<string | null>(new URLSearchParams(window.location.search).get(OPEN_DOCUMENT_PARAM));
	/** The patient whose documents are shown; nobody chosen shows everyone's. */
	let selectedId = $state<string | null>(null);
	let documentsArea = $state<HTMLElement>();

	$effect(() => {
		if (backendUrl) return;
		listed = [...patients];
	});

	$effect(() => {
		if (!backendUrl) return;
		const asked = careListQuery(filter, query);
		let cancelled = false;
		const timer = window.setTimeout(() => {
			void listPatients(asked)
				.then((list) => {
					if (cancelled) return;
					listed = (list.items ?? []).map(toCarePatient);
					if (selectedId && !listed.some((patient) => patient.id === selectedId)) selectedId = null;
				})
				.catch(() => undefined);
		}, query.trim() ? 300 : 0);
		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	});

	$effect(() => {
		if (!backendUrl) return;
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
	let remote = $state<PatientDocument[]>([]);
	let held: string[] = [];
	/** Bumped when a document is sent, so the list reads the API again. */
	let documentsTick = $state(0);

	$effect(() => {
		const onDocuments = () => (documentsTick += 1);
		window.addEventListener('patient-documents-changed', onDocuments);
		return () => window.removeEventListener('patient-documents-changed', onDocuments);
	});

	$effect(() => {
		if (!backendUrl) return;
		void documentsTick;
		const targets = selected ? [selected] : [...listed];
		let cancelled = false;
		const created: string[] = [];
		void (async () => {
			const groups = await Promise.all(
				targets.map(async (patient) => {
					try {
						const items = await listPatientDocuments(patient.id);
						return items.map((item) => toCareDocument(item, patient.name, patient.phone));
					} catch {
						return null;
					}
				}),
			);
			if (cancelled) return;
			const loaded = groups.filter((group): group is PatientDocument[] => group !== null);
			if (loaded.length === 0 && groups.length > 0) return;
			remote = loaded.flat();
			for (const doc of remote) {
				if (cancelled || doc.dataUrl) continue;
				let blob: Blob | null = null;
				try {
					blob = await readPatientDocumentFile(doc.id);
				} catch {
					try {
						blob = await readPatientDocumentDownload(doc.id);
					} catch {
						blob = null;
					}
				}
				if (!blob || cancelled) continue;
				const url = URL.createObjectURL(blob);
				created.push(url);
				remote = remote.map((item) => (item.id === doc.id ? { ...item, dataUrl: url } : item));
			}
			if (cancelled) {
				created.forEach((url) => URL.revokeObjectURL(url));
				return;
			}
			held.forEach((url) => URL.revokeObjectURL(url));
			held = created;
		})();
		return () => {
			cancelled = true;
		};
	});

	onDestroy(() => held.forEach((url) => URL.revokeObjectURL(url)));

	const documents = $derived(backendUrl ? remote : selected ? documentsOf(data.documents, selected.phone) : data.documents);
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
		onSearch={backendUrl ? (text) => (query = text) : undefined}
	/>

	<div bind:this={documentsArea} data-care-documents data-for={selectedId ?? 'everyone'} class="flex min-w-0 scroll-mt-6 flex-col gap-5">
		{#if !backendUrl}<p class="m-0 font-body text-xs text-muted">{text['portal.demoNote']}</p>{/if}
		<DocumentsPanel {text} {documents} mode="doctor" {previewId} onPreview={(id) => (previewId = id)} onDownload={backendUrl ? downloadDocument : undefined} onDelete={backendUrl ? removeDocument : undefined} onShowAll={selected ? () => select(null) : undefined} />
	</div>
</div>
