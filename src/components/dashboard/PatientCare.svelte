<script lang="ts">
	import DocumentsPanel from '../portal/DocumentsPanel.svelte';
	import PatientList from './PatientList.svelte';
	import type { CarePatient } from '../../lib/dashboard/care';
	import { loadPortal, type PortalData } from '../../lib/portal/store';
	import { PORTAL_EN } from '../../lib/portal/text';

	/**
	 * The doctor's and the compounder's view of their patients: the offline and online lists, and the documents patients
	 * upload (with a preview and a download). It reads the same sample data as the patient dashboard, which lives in this
	 * browser (see lib/portal/store.ts). Chats and calls are on the Messages page, and new-document notifications have their
	 * own page in the menu.
	 */
	interface Props {
		patients: readonly CarePatient[];
		/** The name of a patient opens the record. */
		canOpen: boolean;
	}

	let { patients, canOpen }: Props = $props();

	const OPEN_DOCUMENT_PARAM = 'doc';

	const text = PORTAL_EN;

	let data = $state<PortalData>(loadPortal(localStorage));
	// A link from a notification or a chat opens that document at once.
	let previewId = $state<string | null>(new URLSearchParams(window.location.search).get(OPEN_DOCUMENT_PARAM));
</script>

<div data-patient-care class="flex min-w-0 flex-col gap-6">
	<PatientList {patients} openHref={canOpen ? (id) => `/dashboard/patients/${encodeURIComponent(id)}` : undefined} />

	<div class="flex min-w-0 flex-col gap-5">
		<p class="m-0 font-body text-xs text-muted">{text['portal.demoNote']}</p>
		<DocumentsPanel {text} documents={data.documents} mode="doctor" {previewId} onPreview={(id) => (previewId = id)} />
	</div>
</div>
