<script lang="ts">
	import { fillTemplate } from '../../lib/auth-ui/format';
	import { sortNotifications, unreadCount, type Audience, type PortalNotification } from '../../lib/portal/notifications';
	import type { PortalText } from '../../lib/portal/text';

	interface Props {
		text: PortalText;
		/** Only the notifications of this audience are shown. */
		audience: Audience;
		notifications: readonly PortalNotification[];
		onMarkRead: (id: string) => void;
		onMarkAll: () => void;
		onViewDocument: (documentId: string) => void;
	}

	let { text, audience, notifications, onMarkRead, onMarkAll, onViewDocument }: Props = $props();

	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-3 py-1.5 font-body text-sm font-medium text-brand transition hover:bg-mist/60';

	const mine = $derived(sortNotifications(notifications.filter((item) => item.for === audience)));
	const unread = $derived(unreadCount(notifications, audience));
	const dateFormat = $derived(new Intl.DateTimeFormat(text['portal.dateLocale'], { dateStyle: 'medium', timeStyle: 'short' }));

	const sentence = (item: PortalNotification) =>
		fillTemplate(text[`ntf.text.${item.kind}.${audience}`], { name: item.documentName ?? '', patient: item.patient ?? '' });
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
					{#if !item.read}
						<button type="button" data-notification-mark onclick={() => onMarkRead(item.id)} class={BUTTON}>{text['ntf.markRead']}</button>
					{/if}
				</div>
			</li>
		{:else}
			<li class="rounded-2xl border border-card-border/40 p-6 text-center font-body text-sm text-muted">{text['ntf.empty']}</li>
		{/each}
	</ul>
</section>
