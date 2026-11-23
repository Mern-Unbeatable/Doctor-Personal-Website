<script lang="ts">
	import NotificationsPanel from '../portal/NotificationsPanel.svelte';
	import { markAllRead, markRead } from '../../lib/portal/notifications';
	import { loadPortal, savePortal, type PortalData } from '../../lib/portal/store';
	import { PORTAL_EN } from '../../lib/portal/text';

	/**
	 * What patients send the clinic, on its own page of the menu. It reads the same sample data as the patient
	 * dashboard (kept in this browser, see lib/portal/store.ts). A document opens on the Patient Care page.
	 */
	const text = PORTAL_EN;
	const CARE_PAGE = '/dashboard/patient-care';
	const MESSAGES_PAGE = '/dashboard/messages';

	let data = $state<PortalData>(loadPortal(localStorage));

	const update = (next: PortalData) => {
		data = next;
		savePortal(localStorage, next);
	};
</script>

<div data-doctor-notifications class="flex min-w-0 flex-col gap-4">
	<p class="m-0 font-body text-xs text-muted">{text['portal.demoNote']}</p>
	<NotificationsPanel
		{text}
		audience="doctor"
		notifications={data.notifications}
		onMarkRead={(id) => update({ ...data, notifications: markRead(data.notifications, id) })}
		onMarkAll={() => update({ ...data, notifications: markAllRead(data.notifications, 'doctor') })}
		onViewDocument={(id) => window.location.assign(`${CARE_PAGE}?doc=${encodeURIComponent(id)}`)}
		onOpenChat={(patient) => window.location.assign(`${MESSAGES_PAGE}?patient=${encodeURIComponent(patient)}`)}
	/>
</div>
