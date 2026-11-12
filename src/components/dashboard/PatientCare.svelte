<script lang="ts">
	import CallPanel from '../portal/CallPanel.svelte';
	import DocumentsPanel from '../portal/DocumentsPanel.svelte';
	import NotificationsPanel from '../portal/NotificationsPanel.svelte';
	import { markAllRead, markRead, unreadCount } from '../../lib/portal/notifications';
	import { loadPortal, savePortal, type PortalData } from '../../lib/portal/store';
	import { PORTAL_EN } from '../../lib/portal/text';

	/**
	 * The doctor's view of what patients upload and say: documents with a preview, notifications with read marks, and
	 * the same call and message screen the patient has. It reads the same sample data as the patient dashboard, which
	 * lives in this browser (see lib/portal/store.ts).
	 */
	const TABS = [
		{ id: 'documents', label: 'Documents' },
		{ id: 'notifications', label: 'Notifications' },
		{ id: 'communication', label: 'Communication' },
	] as const;
	type Tab = (typeof TABS)[number]['id'];
	const FALLBACK_PATIENT = '+8801712345678';

	const text = PORTAL_EN;

	let data = $state<PortalData>(loadPortal(localStorage));
	let tab = $state<Tab>('documents');
	let previewId = $state<string | null>(null);

	const update = (next: PortalData) => {
		data = next;
		savePortal(localStorage, next);
	};

	const unread = $derived(unreadCount(data.notifications, 'doctor'));
	const patient = $derived(data.documents[0]?.patient ?? FALLBACK_PATIENT);

	function viewDocument(id: string) {
		previewId = id;
		tab = 'documents';
	}
</script>

<div data-patient-care class="flex min-w-0 flex-col gap-5">
	<div role="group" aria-label="Patient care" class="flex flex-wrap gap-2">
		{#each TABS as item (item.id)}
			<button
				type="button"
				data-care-tab={item.id}
				aria-pressed={tab === item.id}
				onclick={() => (tab = item.id)}
				class="flex cursor-pointer items-center gap-2 rounded-full border border-card-border/50 bg-transparent px-4 py-1.5 font-body text-sm text-ink transition hover:bg-mist/50 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-surface"
			>
				{item.label}
				{#if item.id === 'notifications' && unread > 0}
					<span data-badge class="grid min-w-5 place-items-center rounded-full bg-feature px-1.5 text-xs leading-5 text-surface">{unread}</span>
				{/if}
			</button>
		{/each}
	</div>
	<p class="m-0 font-body text-xs text-muted">{text['portal.demoNote']}</p>

	{#if tab === 'documents'}
		<DocumentsPanel {text} documents={data.documents} mode="doctor" {previewId} onPreview={(id) => (previewId = id)} />
	{:else if tab === 'notifications'}
		<NotificationsPanel
			{text}
			audience="doctor"
			notifications={data.notifications}
			onMarkRead={(id) => update({ ...data, notifications: markRead(data.notifications, id) })}
			onMarkAll={() => update({ ...data, notifications: markAllRead(data.notifications, 'doctor') })}
			onViewDocument={viewDocument}
		/>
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
		/>
	{/if}
</div>
