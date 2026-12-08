<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import DocumentsPanel from '../portal/DocumentsPanel.svelte';
	import PatientList from './PatientList.svelte';
	import { listPatientDocuments, readPatientDocumentFile } from '../../lib/api/api';
	import { setBackendUrl } from '../../lib/api/backend';
	import { documentsOf, type CarePatient } from '../../lib/dashboard/care';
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

	const OPEN_DOCUMENT_PARAM = 'doc';

	let data = $state<PortalData>(loadPortal(localStorage));
	// A link from a notification or a chat opens that document at once.
	let previewId = $state<string | null>(new URLSearchParams(window.location.search).get(OPEN_DOCUMENT_PARAM));
	/** The patient whose documents are shown; nobody chosen shows everyone's. */
	let selectedId = $state<string | null>(null);
	let documentsArea = $state<HTMLElement>();

	const selected = $derived(patients.find((patient) => patient.id === selectedId));
	let remote = $state<PatientDocument[]>([]);
	let held: string[] = [];

	$effect(() => {
		if (!backendUrl) return;
		const targets = selected ? [selected] : [...patients];
		let cancelled = false;
		const created: string[] = [];
		void (async () => {
			const groups = await Promise.all(
				targets.map(async (patient) => {
					try {
						const items = await listPatientDocuments(patient.id);
						return await Promise.all(
							items.map(async (item) => {
								const doc = toCareDocument(item, patient.name, patient.phone);
								try {
									const blob = await readPatientDocumentFile(item.id);
									const url = URL.createObjectURL(blob);
									created.push(url);
									doc.dataUrl = url;
								} catch {
									/* The row still shows the name, kind, size and date. */
								}
								return doc;
							}),
						);
					} catch {
						return [] as PatientDocument[];
					}
				}),
			);
			if (cancelled) {
				created.forEach((url) => URL.revokeObjectURL(url));
				return;
			}
			held.forEach((url) => URL.revokeObjectURL(url));
			held = created;
			remote = groups.flat();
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
	<PatientList {patients} openHref={canOpen ? (id) => `/dashboard/patients/${encodeURIComponent(id)}` : undefined} {selectedId} onSelect={select} />

	<div bind:this={documentsArea} data-care-documents data-for={selectedId ?? 'everyone'} class="flex min-w-0 scroll-mt-6 flex-col gap-5">
		{#if !backendUrl}<p class="m-0 font-body text-xs text-muted">{text['portal.demoNote']}</p>{/if}
		<DocumentsPanel {text} {documents} mode="doctor" {previewId} onPreview={(id) => (previewId = id)} onShowAll={selected ? () => select(null) : undefined} />
	</div>
</div>
