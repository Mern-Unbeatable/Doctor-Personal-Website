<script lang="ts">
	import CallPanel from '../portal/CallPanel.svelte';
	import ChatPanel from '../portal/ChatPanel.svelte';
	import DocumentsPanel from '../portal/DocumentsPanel.svelte';
	import PatientList from './PatientList.svelte';
	import type { CarePatient } from '../../lib/dashboard/care';
	import { PORTAL_PATIENT_PHONE } from '../../lib/portal/patient';
	import { loadPortal, savePortal, withMessages, type PortalData } from '../../lib/portal/store';
	import { PORTAL_EN } from '../../lib/portal/text';

	/**
	 * The doctor's and the compounder's view of their patients: the offline and online lists, the documents patients
	 * upload (with a preview and a download), and, for the doctor only, the same call and message screen the patient
	 * has. It reads the same sample data as the patient dashboard, which lives in this browser (see lib/portal/store.ts).
	 * New-document notifications have their own page in the menu.
	 */
	interface Props {
		patients: readonly CarePatient[];
		/** Calls and messages are only for the doctor. */
		canTalk: boolean;
		/** The name of a patient opens the record. */
		canOpen: boolean;
	}

	let { patients, canTalk, canOpen }: Props = $props();

	const TABS = [
		{ id: 'documents', label: 'Documents' },
		{ id: 'communication', label: 'Communication' },
		{ id: 'chat', label: 'Chat' },
	] as const;
	type Tab = (typeof TABS)[number]['id'];
	const OPEN_DOCUMENT_PARAM = 'doc';

	const text = PORTAL_EN;
	const tabs = $derived(canTalk ? TABS : TABS.filter((item) => item.id === 'documents'));

	let data = $state<PortalData>(loadPortal(localStorage));
	let tab = $state<Tab>('documents');
	// A link from a notification opens that document at once.
	let previewId = $state<string | null>(new URLSearchParams(window.location.search).get(OPEN_DOCUMENT_PARAM));

	const update = (next: PortalData) => {
		data = next;
		savePortal(localStorage, next);
	};

	// The doctor's chat and calls are with the one connected patient.
	const patient = PORTAL_PATIENT_PHONE;
</script>

<div data-patient-care class="flex min-w-0 flex-col gap-6">
	<PatientList {patients} openHref={canOpen ? (id) => `/dashboard/patients/${encodeURIComponent(id)}` : undefined} />

	<div class="flex min-w-0 flex-col gap-5">
		{#if tabs.length > 1}
			<div role="group" aria-label="Patient care" class="flex flex-wrap gap-2">
				{#each tabs as item (item.id)}
					<button
						type="button"
						data-care-tab={item.id}
						aria-pressed={tab === item.id}
						onclick={() => (tab = item.id)}
						class="flex cursor-pointer items-center gap-2 rounded-full border border-card-border/50 bg-transparent px-4 py-1.5 font-body text-sm text-ink transition hover:bg-mist/50 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-surface"
					>
						{item.label}
					</button>
				{/each}
			</div>
		{/if}
		<p class="m-0 font-body text-xs text-muted">{text['portal.demoNote']}</p>

		{#if tab === 'documents' || !canTalk}
			<DocumentsPanel {text} documents={data.documents} mode="doctor" {previewId} onPreview={(id) => (previewId = id)} />
		{:else if tab === 'chat'}
			<ChatPanel {text} role="doctor" partner={patient} messages={data.messages} onMessages={(next) => update(withMessages(data, next, 'doctor', patient, Date.now()))} />
		{:else}
			<CallPanel
				{text}
				locale="en"
				role="doctor"
				partner={patient}
				calls={data.calls}
				messages={data.messages}
				onCalls={(next) => update({ ...data, calls: next })}
				onMessages={(next) => update({ ...data, messages: [...next] })}
				showHistory={false}
				showChat={false}
			/>
		{/if}
	</div>
</div>
