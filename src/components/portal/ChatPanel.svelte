<script lang="ts">
	import { portalDateFormat } from '../../lib/portal/date-format';
	import { ArrowLeft, EllipsisVertical, Mic, Phone, SendHorizontal, Trash2, User, Video } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import { formatDuration, sendMessage, type CallMode, type ChatMessage } from '../../lib/portal/call';
	import { primeCallMedia, unlockCallAudio } from '../../lib/portal/call-media';
	import type { PortalText } from '../../lib/portal/text';
	import ConfirmModal from '../ui/ConfirmModal.svelte';

	/**
	 * The written chat between the doctor and the patient. MOCK: the messages are kept in this browser with the rest of the
	 * sample data (see lib/portal/store.ts), so each side sees the other's messages in the same browser. A server replaces
	 * that later. The whole chat can be cleared after an "are you sure?". One message has no delete.
	 */
	interface Props {
		text: PortalText;
		/** Who is writing. */
		role: 'patient' | 'doctor';
		/** The name of the person on the other side. */
		partner: string;
		messages: readonly ChatMessage[];
		onMessages: (next: readonly ChatMessage[]) => void;
		/** A title instead of "Messages" (the doctor's page names the patient). */
		heading?: string;
		/** Fill the room it is given (the messages scroll inside), for a page that is only the chat. */
		tall?: boolean;
		/** A button that takes the place of the microphone beside the message box. */
		attach?: Snippet;
		/** When given, a message about a sent document has a button that opens that document. */
		onOpenDocument?: (documentId: string) => void;
		/** When given, the top of the chat looks like a messaging app: the person, and a phone and a video icon that start a call. */
		onCall?: (mode: CallMode) => void;
		/** False while the doctor is not available. Answering a call that is already ringing does not use these buttons. */
		callsEnabled?: boolean;
		/** A line under the name at the top (who is there, or the number). */
		subtitle?: string;
		/** Clears the whole chat on the server. Without it, clearing only changes the list in this browser. */
		onClear?: () => void;
		/** When given, an arrow at the top left goes back to the list of chats (only on a phone or tablet, where the chat fills the screen). */
		onBack?: () => void;
		backLabel?: string;
	}

	let { text, role, partner, messages, onMessages, heading, tall = false, attach, onOpenDocument, onCall, callsEnabled = true, subtitle, onClear, onBack, backLabel = 'All chats' }: Props = $props();

	const CARD = 'flex min-w-0 flex-col gap-5 rounded-3xl border border-card-border/40 bg-surface/80 p-4 shadow-[0_8px_30px_rgb(20_20_20/0.05)] xs:p-6';
	const CALL_BUTTON = 'grid size-9 shrink-0 min-[425px]:size-10 cursor-pointer place-items-center rounded-full border border-card-border bg-transparent text-brand transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-40';
	const DANGER_GHOST = 'inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-300 bg-transparent px-3 py-1.5 font-body text-xs font-medium text-red-700 transition hover:bg-red-50';

	let draft = $state('');
	/** The "more" menu at the top (Clear chat), open or not. */
	let menuOpen = $state(false);
	let listening = $state(false);
	let chatList = $state<HTMLUListElement>();
	/** What the "are you sure?" popup asks about; kept after it closes so its words do not vanish while it fades out. */
	let ask = $state<{ kind: 'chat.clear' } | null>(null);
	let askOpen = $state(false);

	const otherParty = $derived(heading || (role === 'patient' ? text['call.doctor'] : partner));
	const dateFormat = $derived(portalDateFormat(text['portal.dateLocale']));

	// The newest message is always in view.
	$effect(() => {
		void messages;
		if (chatList) chatList.scrollTop = chatList.scrollHeight;
	});

	// A chat that was hidden (another section of the dashboard was open) has no size, so it could not scroll then:
	// when it shows up, the newest message comes into view.
	$effect(() => {
		if (!chatList || typeof ResizeObserver === 'undefined') return;
		const list = chatList;
		let shown = list.clientHeight > 0;
		const watcher = new ResizeObserver(() => {
			const nowShown = list.clientHeight > 0;
			if (nowShown && !shown) list.scrollTop = list.scrollHeight;
			shown = nowShown;
		});
		watcher.observe(list);
		return () => watcher.disconnect();
	});

	function send(event: SubmitEvent) {
		event.preventDefault();
		onMessages(sendMessage(messages, draft, role, Date.now()));
		draft = '';
	}

	/** Enter sends, Shift+Enter makes a new line. */
	function onKeydown(event: KeyboardEvent) {
		if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
		event.preventDefault();
		(event.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
	}

	/** The voice button: a mock. Stopping puts a sample sentence in the box (no speech is recognised). */
	function toggleVoice() {
		if (listening) draft = [draft.trim(), text['chat.voice.sample']].filter(Boolean).join(' ');
		listening = !listening;
	}

	function confirmAsk() {
		if (!ask) return;
		if (ask.kind === 'chat.clear') {
			if (onClear) onClear();
			else onMessages([]);
		}
	}

	const askFor = (next: NonNullable<typeof ask>) => {
		ask = next;
		askOpen = true;
	};
</script>

<svelte:window
	onclick={(event) => {
		if (menuOpen && !(event.target as Element | null)?.closest('[data-chat-menu], [data-chat-menu-list]')) menuOpen = false;
	}}
	onkeydown={(event) => {
		if (event.key === 'Escape') menuOpen = false;
	}}
/>

<section data-chat-panel class={[CARD, tall && 'min-h-0 flex-1']} aria-label={text['chat.title']}>
	<header class="flex items-center justify-between gap-3">
		<div class="flex min-w-0 items-center gap-2.5 min-[425px]:gap-3">
			{#if onBack}
				<button type="button" data-thread-back onclick={onBack} title={backLabel} class="-ml-1 grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-ink transition hover:bg-mist/60 lg:hidden">
					<ArrowLeft class="size-5" aria-hidden="true" /><span class="sr-only">{backLabel}</span>
				</button>
			{/if}
			{#if onCall}
				<span class="hidden size-9 shrink-0 place-items-center min-[360px]:grid min-[425px]:size-11 rounded-full bg-brand text-surface" aria-hidden="true"><User class="size-5" strokeWidth={1.75} /></span>
			{/if}
			<div class="flex min-w-0 flex-col">
				<h2 class="m-0 truncate font-display text-base font-semibold text-ink min-[425px]:text-lg">
					{heading ?? text['chat.title']}
					{#if messages.length > 0 && !onCall}<span data-chat-count class="ml-1.5 rounded-full bg-mist px-2 py-0.5 font-body text-xs font-medium text-brand">{messages.length}</span>{/if}
				</h2>
				{#if subtitle}<span data-chat-subtitle class="truncate font-body text-xs text-muted">{subtitle}</span>{/if}
			</div>
		</div>
		<div class="flex shrink-0 items-center gap-1.5 min-[425px]:gap-2">
			{#if onCall}
				<button type="button" data-call-start="audio" title={text['call.startAudio']} disabled={!callsEnabled} onclick={() => callsEnabled && (unlockCallAudio(), primeCallMedia('audio'), onCall('audio'))} class={CALL_BUTTON}><Phone class="size-4" aria-hidden="true" /><span class="sr-only">{text['call.startAudio']}</span></button>
				<button type="button" data-call-start="video" title={text['call.startVideo']} disabled={!callsEnabled} onclick={() => callsEnabled && (unlockCallAudio(), primeCallMedia('video'), onCall('video'))} class={CALL_BUTTON}><Video class="size-4" aria-hidden="true" /><span class="sr-only">{text['call.startVideo']}</span></button>
			{/if}
			{#if messages.length > 0 && onCall}
				<div class="relative z-30">
					<button type="button" data-chat-menu aria-haspopup="menu" aria-expanded={menuOpen} title={text['chat.menu']} onclick={() => (menuOpen = !menuOpen)} class={CALL_BUTTON}><EllipsisVertical class="size-4" aria-hidden="true" /><span class="sr-only">{text['chat.menu']}</span></button>
					{#if menuOpen}
						<div role="menu" data-chat-menu-list class="absolute right-0 top-full z-20 mt-2 w-52 overflow-hidden rounded-2xl border border-card-border/50 bg-surface p-1.5 shadow-[0_16px_40px_rgb(20_20_20/0.18)]">
							<button type="button" role="menuitem" data-chat-clear onclick={() => ((menuOpen = false), askFor({ kind: 'chat.clear' }))} class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border-0 bg-transparent px-3 py-2.5 text-left font-body text-sm font-medium text-red-700 transition hover:bg-red-50"><Trash2 class="size-4" aria-hidden="true" />{text['chat.clear']}</button>
						</div>
					{/if}
				</div>
			{:else if messages.length > 0}
				<button type="button" data-chat-clear onclick={() => askFor({ kind: 'chat.clear' })} class={DANGER_GHOST}><Trash2 class="size-3.5" aria-hidden="true" />{text['chat.clear']}</button>
			{/if}
		</div>
	</header>

	<ul bind:this={chatList} class={['slim-scroll relative m-0 flex list-none flex-col gap-3 overflow-y-auto rounded-2xl bg-mist/40 p-3 xs:p-4', tall ? 'min-h-0 flex-1' : 'max-h-96 min-h-56']} aria-live="polite">
		{#each messages as message (message.id)}
			{@const mine = message.from === role}
			<li data-chat-message data-from={message.from} class={['group flex max-w-[88%] items-end gap-1.5', mine ? 'flex-row-reverse self-end' : 'self-start']}>
				<div class={['min-w-0 px-4 py-2.5 font-body text-sm shadow-sm', mine ? 'rounded-2xl rounded-br-md bg-brand text-surface' : 'rounded-2xl rounded-bl-md bg-surface text-ink']}>
					{#if message.documentId}
						<span data-chat-document class="flex flex-col items-start gap-1.5">
							<span class="text-xs font-medium opacity-80">{text['chat.document.sent']}</span>
							<span class="wrap-break-word font-medium">{message.documentName ?? message.text}</span>
							{#if onOpenDocument}
								<button type="button" data-chat-document-view onclick={() => onOpenDocument(message.documentId ?? '')} class="cursor-pointer rounded-full border border-current bg-transparent px-3 py-1 font-body text-xs font-medium text-inherit transition hover:opacity-80">{text['ntf.viewDocument']}</button>
							{/if}
						</span>
					{:else if message.call}
						<span data-chat-call data-mode={message.call.mode} class="flex items-center gap-3">
							<span class={['grid size-10 shrink-0 place-items-center rounded-full', mine ? 'bg-surface/20' : 'bg-mist text-brand']}>
								{#if message.call.mode === 'video'}<Video class="size-5" aria-hidden="true" />{:else}<Phone class="size-5" aria-hidden="true" />{/if}
							</span>
							<span class="flex min-w-0 flex-col">
								<span class="font-semibold">{text[`chat.call.${message.call.mode}`] ?? message.text}</span>
								<span data-chat-call-duration class="text-xs opacity-80">{formatDuration(message.call.durationSec)}</span>
							</span>
						</span>
					{:else}
						<span class="wrap-break-word whitespace-pre-wrap">{message.text}</span>
					{/if}
					<span class={['mt-1 block text-[0.7rem]', mine ? 'text-surface/80' : 'text-muted']}>{mine ? text['chat.you'] : otherParty} &middot; {dateFormat.format(message.at)}</span>
				</div>
			</li>
		{:else}
			<li class="m-auto font-body text-sm text-muted">{text['chat.empty']}</li>
		{/each}
	</ul>

	<form onsubmit={send} class="flex flex-col gap-2">
		<label class="sr-only" for="chat-input-{role}">{text['chat.placeholder']}</label>
		<div class="flex items-end gap-2 rounded-2xl border border-card-border/60 bg-surface p-2 transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
			<textarea
				id="chat-input-{role}"
				data-chat-input
				bind:value={draft}
				onkeydown={onKeydown}
				rows="1"
				placeholder={text['chat.placeholder']}
				class="slim-scroll field-sizing-content max-h-32 min-h-10 min-w-0 flex-1 resize-none border-0 bg-transparent px-2 py-2.5 font-body leading-5 text-sm text-ink outline-none placeholder:text-muted"
			></textarea>
			{#if attach}
				{@render attach()}
			{:else}
			<button type="button" data-chat-voice aria-pressed={listening} onclick={toggleVoice} class="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-card-border bg-transparent text-brand transition hover:bg-mist/60 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-surface">
				<Mic class="size-4" aria-hidden="true" /><span class="sr-only">{listening ? text['chat.voice.stop'] : text['chat.voice.start']}</span>
			</button>
			{/if}
			<button type="submit" data-chat-send class="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-brand text-surface transition hover:bg-feature">
				<SendHorizontal class="size-4" aria-hidden="true" /><span class="sr-only">{text['chat.send']}</span>
			</button>
		</div>
		{#if listening}<p role="status" class="m-0 font-body text-xs font-medium text-brand">{text['chat.voice.listening']}</p>{/if}
	</form>
</section>

<ConfirmModal
	name="chat"
	bind:open={askOpen}
	title={ask ? text[`${ask.kind}.title`] : ''}
	message={ask ? text[`${ask.kind}.message`] : ''}
	confirmLabel={text['confirm.yes']}
	cancelLabel={text['confirm.no']}
	onconfirm={confirmAsk}
/>
