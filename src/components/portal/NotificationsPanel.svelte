<script lang="ts">
	import { portalDateFormat } from '../../lib/portal/date-format';
	import { fillTemplate } from '../../lib/auth-ui/format';
	import { sortNotifications, unreadCount, type Audience, type PortalNotification } from '../../lib/portal/notifications';
	import type { PortalText } from '../../lib/portal/text';
	import ConfirmModal from '../ui/ConfirmModal.svelte';

	interface Props {
		text: PortalText;
		/** Only the notifications of this audience are shown. */
		audience: Audience;
		notifications: readonly PortalNotification[];
		onMarkRead: (id: string) => void;
		onMarkAll: () => void;
		onViewDocument: (documentId: string) => void;
		/** When given, a new-message notification has an "Open chat" button that opens the chat with that patient. */
		onOpenChat?: (patient: string) => void;
		/** When given, each notification can be deleted (after an "are you sure?"). */
		onDelete?: (id: string) => void;
	}

	let { text, audience, notifications, onMarkRead, onMarkAll, onViewDocument, onOpenChat, onDelete }: Props = $props();

	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-3 py-1.5 font-body text-sm font-medium text-brand transition hover:bg-mist/60';

	const mine = $derived(sortNotifications(notifications.filter((item) => item.for === audience)));
	const unread = $derived(unreadCount(notifications, audience));
	const dateFormat = $derived(portalDateFormat(text['portal.dateLocale']));

	const DANGER = 'cursor-pointer rounded-lg border border-red-300 bg-transparent px-3 py-1.5 font-body text-sm font-medium text-red-700 transition hover:bg-red-50';
	let deletingId = $state<string | null>(null);
	let askOpen = $state(false);

	const sentence = (item: PortalNotification) =>
		item.text ?? fillTemplate(text[`ntf.text.${item.kind}.${audience}`], { name: item.documentName ?? '', patient: item.patient ?? '', doctor: text['call.doctor'] });
</script>

<section class="flex min-w-0 flex-col gap-4" aria-label={text['ntf.title']}>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h2 class="m-0 font-display text-lg font-semibold text-ink">{text['ntf.title']}</h2>
		<button type="button" data-notifications-mark-all disabled={unread === 0} onclick={onMarkAll} class="{BUTTON} disabled:cursor-not-allowed disabled:opacity-40">{text['ntf.markAll']}</button>
	</div>
	<ul class="m-0 grid list-none gap-3 p-0">
		{#each mine as item (item.id)}
			<li data-notification data-read={item.read} class={['grid min-w-0 gap-3 rounded-2xl border p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center', item.read ? 'border-card-border/40 bg-surface/50' : 'border-brand/50 bg-surface/90']}>
				<div class="flex min-w-0 flex-col gap-1">
					<p class="m-0 wrap-break-word font-body text-sm text-ink">{sentence(item)}</p>
					<p class="m-0 flex flex-wrap items-center gap-2 font-body text-xs text-muted">
						<time datetime={new Date(item.at).toISOString()}>{dateFormat.format(item.at)}</time>
						<span class={['rounded-full px-2 py-0.5 font-medium', item.read ? 'bg-mist text-muted' : 'bg-brand text-surface']}>{item.read ? text['ntf.read'] : text['ntf.unread']}</span>
					</p>
				</div>
				<div class="flex flex-wrap gap-2">
					{#if item.documentId}
						<button type="button" data-notification-view onclick={() => onViewDocument(item.documentId ?? '')} class={BUTTON}>{text['ntf.viewDocument']}</button>
					{/if}
					{#if item.kind === 'message' && onOpenChat}
						<button type="button" data-notification-open-chat onclick={() => onOpenChat(item.patient ?? '')} class={BUTTON}>{text['ntf.openChat']}</button>
					{/if}
					{#if !item.read}
						<button type="button" data-notification-mark onclick={() => onMarkRead(item.id)} class={BUTTON}>{text['ntf.markRead']}</button>
					{/if}
						{#if onDelete}
							<button type="button" data-notification-delete onclick={() => ((deletingId = item.id), (askOpen = true))} class={DANGER}>{text['ntf.delete']}</button>
						{/if}
				</div>
			</li>
		{:else}
			<li class="rounded-2xl border border-card-border/40 p-6 text-center font-body text-sm text-muted">{text['ntf.empty']}</li>
		{/each}
	</ul>
</section>

{#if onDelete}
	<ConfirmModal
		name="notification"
		bind:open={askOpen}
		title={text['ntf.delete.title']}
		message={text['ntf.delete.message']}
		confirmLabel={text['ntf.delete.confirm']}
		cancelLabel={text['ntf.delete.cancel']}
		onconfirm={() => deletingId && onDelete(deletingId)}
		oncancel={() => (deletingId = null)}
	/>
{/if}
