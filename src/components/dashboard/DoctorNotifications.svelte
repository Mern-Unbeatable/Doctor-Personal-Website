<script lang="ts">
	import { untrack } from 'svelte';
	import { createQuery } from '@tanstack/svelte-query';
	import NotificationsPanel from '../portal/NotificationsPanel.svelte';
	import { NOTIFICATION_KEY, deleteNotification, getNotification, listNotifications, markAllNotificationsRead, markNotificationRead } from '../../lib/api/api';
	import { setBackendUrl } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { clinicNotification, notificationProblemText } from '../../lib/notifications/from-api';
	import { PORTAL_EN } from '../../lib/portal/text';

	/**
	 * The signed-in person's notifications from the backend: the list, one item, mark read, mark all, and delete.
	 * A document opens on Patient Care. A message opens that chat.
	 */
	interface Props {
		backendUrl: string;
	}

	let { backendUrl }: Props = $props();
	setBackendUrl(untrack(() => backendUrl));

	const text = PORTAL_EN;
	const CARE_PAGE = '/dashboard/patient-care';
	const MESSAGES_PAGE = '/dashboard/messages';
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-3.5 py-2 font-body text-sm font-medium text-brand transition hover:bg-mist/60';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface no-underline transition hover:bg-feature';

	const client = () => getQueryClient();
	const list = createQuery(() => ({ queryKey: [...NOTIFICATION_KEY, 'list'], queryFn: listNotifications }), client);
	let busy = $state(false);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));
	const statusOf = (error: unknown) => (isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0);
	const problem = (error: unknown) => notificationProblemText(statusOf(error), isApiError(error) ? error.message : '');

	async function refresh() {
		await client().invalidateQueries({ queryKey: NOTIFICATION_KEY });
		window.dispatchEvent(new CustomEvent('notifications-changed'));
	}

	async function markOne(id: string) {
		if (busy) return;
		busy = true;
		try {
			await markNotificationRead(id);
			await getNotification(id);
			await refresh();
		} catch (error) {
			toast('Notification not marked read', 'error', problem(error));
			await refresh();
		} finally {
			busy = false;
		}
	}

	async function markAll() {
		if (busy) return;
		busy = true;
		try {
			await markAllNotificationsRead();
			await refresh();
		} catch (error) {
			toast('Notifications not marked read', 'error', problem(error));
		} finally {
			busy = false;
		}
	}

	async function remove(id: string) {
		if (busy) return;
		busy = true;
		try {
			await deleteNotification(id);
			toast('Notification deleted', 'success');
			await refresh();
		} catch (error) {
			toast('Notification not deleted', 'error', problem(error));
		} finally {
			busy = false;
		}
	}
</script>

<div data-doctor-notifications class="flex min-w-0 flex-col gap-4">
	{#if list.isPending}
		<ul class="m-0 grid list-none gap-3 p-0" aria-hidden="true" data-notifications-loading>
			{#each [0, 1, 2] as placeholder (placeholder)}<li class="h-20 animate-pulse rounded-2xl border border-card-border/40 bg-mist-light/40"></li>{/each}
		</ul>
	{:else if list.isError}
		<div data-notifications-error role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
			<p class="m-0 font-body text-sm font-medium text-ink">{problem(list.error)}</p>
			{#if statusOf(list.error) === 401}<a href="/login" class={PRIMARY}>Sign in</a>{:else}<button type="button" data-notifications-retry onclick={() => list.refetch()} class={BUTTON}>Try again</button>{/if}
		</div>
	{:else}
		{@const rows = (list.data?.items ?? []).map((record) => clinicNotification(record))}
		<NotificationsPanel
			{text}
			audience="doctor"
			notifications={rows}
			onMarkRead={markOne}
			onMarkAll={markAll}
			onViewDocument={(id) => window.location.assign(`${CARE_PAGE}?doc=${encodeURIComponent(id)}`)}
			onOpenChat={(patient) => window.location.assign(`${MESSAGES_PAGE}?patient=${encodeURIComponent(patient)}`)}
			onDelete={remove}
		/>
	{/if}
</div>
