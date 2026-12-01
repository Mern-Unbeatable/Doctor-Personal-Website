<script lang="ts">
	import { portalDateFormat } from '../../lib/portal/date-format';
	import { ChevronRight, CircleCheck, Mic, MicOff, Phone, PhoneOff, SendHorizontal, Trash2, User, Video, VideoOff } from '@lucide/svelte';
	import { fillTemplate } from '../../lib/auth-ui/format';
	import { appendCall, endCall, formatDuration, initialCall, markConnected, removeCall, removeMessage, sendMessage, startCall, toggleCamera, toggleMic, type CallMode, type CallRecord, type ChatMessage } from '../../lib/portal/call';
	import type { Locale } from '../../lib/i18n/locale';
	import type { PortalText } from '../../lib/portal/text';
	import ConfirmModal from '../ui/ConfirmModal.svelte';

	/**
	 * Video and audio call screen, voice-to-text button and message box. MOCK: the states are real, but no sound or
	 * picture is sent and no speech is recognised (see lib/portal/call.ts). Messages and calls can be deleted, one by one
	 * or all at once, after an "are you sure?".
	 */
	interface Props {
		text: PortalText;
		locale: Locale;
		/** Who is using the screen. */
		role: 'patient' | 'doctor';
		/** The name of the person on the other side. */
		partner: string;
		calls: readonly CallRecord[];
		messages: readonly ChatMessage[];
		onCalls: (next: CallRecord[]) => void;
		onMessages: (next: readonly ChatMessage[]) => void;
		/** Show the call history under the call screen. */
		showHistory?: boolean;
		/** Show the message box beside the call screen. */
		showChat?: boolean;
		/** Fill the room it is given (large screens), so the page is as tall as the window. */
		fill?: boolean;
	}

	let { text, locale, role, partner, calls, messages, onCalls, onMessages, showHistory = true, showChat = true, fill = false }: Props = $props();

	const CONNECT_DELAY_MS = 1200;
	const TICK_MS = 1000;
	const MS_PER_SECOND = 1000;
	/** The history shows this many latest calls; the rest wait behind "Show more". */
	const RECENT_CALLS = 3;

	const CARD = 'flex min-w-0 flex-col gap-5 rounded-3xl border border-card-border/40 bg-surface/80 p-4 shadow-[0_8px_30px_rgb(20_20_20/0.05)] xs:p-6';
	const HEADING = 'm-0 font-display text-lg font-semibold text-ink';
	const GHOST = 'inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-card-border bg-transparent px-3 py-1.5 font-body text-xs font-medium text-brand transition hover:bg-mist/60';
	const DANGER_GHOST = 'inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-300 bg-transparent px-3 py-1.5 font-body text-xs font-medium text-red-700 transition hover:bg-red-50';
	const CTA = 'inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-0 bg-brand px-4 py-3.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-40';
	const ROUND = 'grid size-12 cursor-pointer place-items-center rounded-full border-0 bg-surface/20 text-surface backdrop-blur-sm transition hover:bg-surface/35 aria-pressed:bg-surface aria-pressed:text-brand disabled:cursor-not-allowed disabled:opacity-40';
	const OPTION = 'group flex w-full cursor-pointer items-center gap-4 rounded-2xl border border-card-border/50 bg-surface p-4 text-left font-body transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none';
	const PATIENT_TIPS = ['call.tip.1', 'call.tip.2', 'call.tip.3'] as const;
	const DOCTOR_TIPS = ['call.doctor.tip.1', 'call.doctor.tip.2', 'call.doctor.tip.3'] as const;
	const tips = $derived(role === 'doctor' ? DOCTOR_TIPS : PATIENT_TIPS);
	const videoHint = $derived(role === 'doctor' ? text['call.doctor.video.hint'] : text['call.video.hint']);
	const ICON_BUTTON = 'grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted transition hover:bg-red-50 hover:text-red-700 focus-visible:bg-red-50 focus-visible:text-red-700';

	let call = $state(initialCall());
	let now = $state(Date.now());
	let draft = $state('');
	let listening = $state(false);
	let showAllCalls = $state(false);
	let chatList = $state<HTMLUListElement>();

	/** What the "are you sure?" popup asks about. It is kept after the popup closes, so its words do not vanish while it fades out. */
	type Ask = { kind: 'chat.delete' | 'chat.clear' | 'call.delete' | 'call.clear'; id?: string };
	let ask = $state<Ask | null>(null);
	let askOpen = $state(false);

	const shownCalls = $derived(showAllCalls ? calls : calls.slice(0, RECENT_CALLS));
	const hiddenCount = $derived(Math.max(0, calls.length - RECENT_CALLS));

	const busy = $derived(call.status === 'connecting' || call.status === 'in-call');
	const inCall = $derived(call.status === 'in-call');
	const elapsed = $derived(inCall && call.startedAt !== undefined ? Math.max(0, Math.floor((now - call.startedAt) / MS_PER_SECOND)) : 0);
	const dateFormat = $derived(portalDateFormat(text['portal.dateLocale']));
	const statusText = $derived(fillTemplate(text[`call.status.${call.status}`], { duration: formatDuration(elapsed) }));
	const otherParty = $derived(role === 'patient' ? text['call.doctor'] : partner);

	// A call connects a moment after it starts.
	$effect(() => {
		if (call.status !== 'connecting') return;
		const timer = setTimeout(() => (call = markConnected(call, Date.now())), CONNECT_DELAY_MS);
		return () => clearTimeout(timer);
	});

	// The call timer ticks once a second while a call is going on.
	$effect(() => {
		if (call.status !== 'in-call') return;
		const timer = setInterval(() => (now = Date.now()), TICK_MS);
		return () => clearInterval(timer);
	});

	// The newest message is always in view.
	$effect(() => {
		void messages.length;
		if (chatList) chatList.scrollTop = chatList.scrollHeight;
	});

	const begin = (mode: CallMode) => (call = startCall(call, mode));

	function finish() {
		const { state, record } = endCall(call, Date.now(), text['call.doctor']);
		call = state;
		if (record) onCalls(appendCall(calls, record));
	}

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
		if (ask.kind === 'chat.delete' && ask.id) onMessages(removeMessage(messages, ask.id));
		else if (ask.kind === 'chat.clear') onMessages([]);
		else if (ask.kind === 'call.delete' && ask.id) onCalls(removeCall(calls, ask.id));
		else if (ask.kind === 'call.clear') onCalls([]);
	}

	const askFor = (next: Ask) => {
		ask = next;
		askOpen = true;
	};

	const modeLabel = (mode: CallMode) => text[`call.mode.${mode}`];
	const waiting = $derived(!busy);
	const dotClass = $derived(call.status === 'in-call' ? 'bg-emerald-500 motion-safe:animate-pulse' : call.status === 'connecting' ? 'bg-amber-400 motion-safe:animate-pulse' : 'bg-muted/50');
</script>

<div data-call-panel class={['grid min-w-0 gap-6', fill && 'lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)]', showChat ? 'min-[1200px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]' : 'lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]']}>
	<!-- Talk: who, the call screen, the two start buttons and the history -->
	<section class={[CARD, fill && 'lg:min-h-0']} aria-label={text['call.title']}>
		<header class="flex flex-wrap items-center justify-between gap-3">
			<div class="flex min-w-0 items-center gap-3">
				<span class="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-surface" aria-hidden="true"><User class="size-5" strokeWidth={1.75} /></span>
				<div class="flex min-w-0 flex-col">
					<h2 class="{HEADING} truncate">{text['call.title']}</h2>
					<span class="truncate font-body text-sm text-muted">{otherParty}</span>
				</div>
			</div>
			<p data-call-status data-status={call.status} role="status" class="m-0 inline-flex items-center gap-2 rounded-full bg-mist px-3 py-1.5 font-body text-xs font-medium text-ink">
				<span class="size-2 rounded-full {dotClass}" aria-hidden="true"></span>
				{statusText}
			</p>
		</header>

		<div class={['relative grid min-w-0 place-items-center overflow-hidden rounded-2xl bg-linear-to-br from-feature to-brand text-surface', showChat ? 'aspect-video min-h-72' : fill ? 'min-h-80 flex-1 lg:min-h-0' : 'min-h-80 flex-1 lg:min-h-96']}>
			<!-- soft light, so the screen is not a flat box -->
			<span class="pointer-events-none absolute -left-16 -top-16 size-56 rounded-full bg-surface/10 blur-3xl" aria-hidden="true"></span>
			<span class="pointer-events-none absolute -bottom-20 -right-12 size-64 rounded-full bg-surface/10 blur-3xl" aria-hidden="true"></span>
			{#if waiting}
				<span class="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-ink/30 px-2.5 py-1 font-body text-xs font-medium text-surface backdrop-blur-sm"><span class="size-1.5 rounded-full bg-emerald-400" aria-hidden="true"></span>{text['call.available']}</span>
			{/if}
			<div class={['flex flex-col items-center gap-3 px-4 text-center', busy && 'pb-14']}>
				<span class={['grid size-20 place-items-center rounded-full bg-surface/15 shadow-[0_0_60px_rgb(255_255_255/0.2)] ring-4 xs:size-24 lg:size-28', inCall ? 'ring-emerald-400/70 motion-safe:animate-pulse' : 'ring-surface/25']} aria-hidden="true">
					<User class="size-9 xs:size-10" strokeWidth={1.5} />
				</span>
				<span class="font-display text-xl">{otherParty}</span>
				{#if inCall && call.mode === 'video' && !call.camera}<span class="font-body text-sm text-surface/85">{text['call.cameraOff']}</span>{/if}
			</div>

			{#if inCall}
				<span class="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-ink/40 px-2.5 py-1 font-body text-xs font-medium text-surface backdrop-blur-sm">
					<span class="size-1.5 rounded-full bg-emerald-400" aria-hidden="true"></span>{text['call.live']} &middot; {formatDuration(elapsed)}
				</span>
				{#if !call.mic}
					<span class="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-red-600/90 px-2.5 py-1 font-body text-xs font-medium text-surface"><MicOff class="size-3.5" aria-hidden="true" />{text['call.micOff']}</span>
				{/if}
			{/if}

			{#if busy}
				<div class="absolute inset-x-0 bottom-3 flex items-center justify-center gap-3">
					<button type="button" data-call-mic aria-pressed={call.mic} disabled={!inCall} onclick={() => (call = toggleMic(call))} class={ROUND}>
						{#if call.mic}<Mic class="size-5" aria-hidden="true" />{:else}<MicOff class="size-5" aria-hidden="true" />{/if}
						<span class="sr-only">{call.mic ? text['call.mic.mute'] : text['call.mic.unmute']}</span>
					</button>
					{#if call.mode === 'video'}
						<button type="button" data-call-camera aria-pressed={call.camera} disabled={!inCall} onclick={() => (call = toggleCamera(call))} class={ROUND}>
							{#if call.camera}<Video class="size-5" aria-hidden="true" />{:else}<VideoOff class="size-5" aria-hidden="true" />{/if}
							<span class="sr-only">{call.camera ? text['call.camera.off'] : text['call.camera.on']}</span>
						</button>
					{/if}
					<button type="button" data-call-end onclick={finish} class="grid size-12 cursor-pointer place-items-center rounded-full border-0 bg-red-600 text-surface transition hover:bg-red-700">
						<PhoneOff class="size-5" aria-hidden="true" />
						<span class="sr-only">{text['call.end']}</span>
					</button>
				</div>
			{/if}
		</div>

		{#if showChat}
		<div class="grid gap-3 min-[480px]:grid-cols-2">
			<button type="button" data-call-start="video" disabled={busy} onclick={() => begin('video')} class={CTA}><Video class="size-5" aria-hidden="true" />{text['call.startVideo']}</button>
			<button type="button" data-call-start="audio" disabled={busy} onclick={() => begin('audio')} class={CTA}><Phone class="size-5" aria-hidden="true" />{text['call.startAudio']}</button>
		</div>
		<p class="m-0 text-center font-body text-xs text-muted">{text['call.demo']}</p>
		{/if}

		{#if showHistory}
			<div class="flex flex-col gap-3 border-t border-card-border/40 pt-5" data-call-history>
				<div class="flex flex-wrap items-center justify-between gap-2">
					<h3 class="m-0 font-display text-base font-semibold text-ink">
						{text['call.history']}
						{#if calls.length > 0}<span data-call-count class="ml-1.5 rounded-full bg-mist px-2 py-0.5 font-body text-xs font-medium text-brand">{calls.length}</span>{/if}
					</h3>
					{#if calls.length > 0}
						<button type="button" data-call-clear onclick={() => askFor({ kind: 'call.clear' })} class={DANGER_GHOST}><Trash2 class="size-3.5" aria-hidden="true" />{text['call.clear']}</button>
					{/if}
				</div>
				<ul class="m-0 flex max-h-72 list-none flex-col gap-2 overflow-y-auto p-0">
					{#each shownCalls as record (record.id)}
						<li data-call-record data-mode={record.mode} class="flex items-center gap-3 rounded-2xl border border-card-border/40 bg-surface px-3.5 py-2.5 font-body text-sm text-ink">
							<span class="grid size-9 shrink-0 place-items-center rounded-full bg-mist text-brand" aria-hidden="true">
								{#if record.mode === 'video'}<Video class="size-4" />{:else}<Phone class="size-4" />{/if}
							</span>
							<span class="flex min-w-0 flex-1 flex-col">
								<span class="truncate font-medium">{modeLabel(record.mode)} &middot; {record.with}</span>
								<span class="text-xs text-muted">{dateFormat.format(record.startedAt)}</span>
							</span>
							<span class="shrink-0 rounded-full bg-mist px-2.5 py-0.5 text-xs font-medium text-brand">{formatDuration(record.durationSec)}</span>
							<button type="button" data-call-delete onclick={() => askFor({ kind: 'call.delete', id: record.id })} class={ICON_BUTTON}>
								<Trash2 class="size-4" aria-hidden="true" /><span class="sr-only">{text['call.delete']}</span>
							</button>
						</li>
					{:else}
						<li class="rounded-2xl border border-dashed border-card-border/60 px-4 py-5 text-center font-body text-sm text-muted">{text['call.history.empty']}</li>
					{/each}
				</ul>
				{#if hiddenCount > 0 || showAllCalls}
					<button type="button" data-call-history-toggle aria-expanded={showAllCalls} onclick={() => (showAllCalls = !showAllCalls)} class="{GHOST} self-start">
						{showAllCalls ? text['call.history.less'] : fillTemplate(text['call.history.more'], { count: String(hiddenCount) })}
					</button>
				{/if}
			</div>
		{/if}
	</section>

	{#if !showChat}
		<!-- Choose how to talk, and what to do before starting -->
		<aside class={[CARD, fill && 'lg:min-h-0']} aria-label={text['call.choose']}>
			<h2 class={HEADING}>{text['call.choose']}</h2>
			<div class="flex flex-col gap-3">
				<button type="button" data-call-start="video" disabled={busy} onclick={() => begin('video')} class={OPTION}>
					<span class="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-surface" aria-hidden="true"><Video class="size-5" /></span>
					<span class="flex min-w-0 flex-1 flex-col"><span class="font-display text-base font-semibold text-ink">{text['call.startVideo']}</span><span class="text-sm text-muted">{videoHint}</span></span>
					<ChevronRight class="size-5 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden="true" />
				</button>
				<button type="button" data-call-start="audio" disabled={busy} onclick={() => begin('audio')} class={OPTION}>
					<span class="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-surface" aria-hidden="true"><Phone class="size-5" /></span>
					<span class="flex min-w-0 flex-1 flex-col"><span class="font-display text-base font-semibold text-ink">{text['call.startAudio']}</span><span class="text-sm text-muted">{text['call.audio.hint']}</span></span>
					<ChevronRight class="size-5 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden="true" />
				</button>
			</div>

			<div class="flex flex-col gap-3 rounded-2xl bg-mist/60 p-4">
				<h3 class="m-0 font-display text-base font-semibold text-ink">{text['call.tips.title']}</h3>
				<ul class="m-0 flex list-none flex-col gap-2.5 p-0">
					{#each tips as tip}
						<li class="flex items-start gap-2.5 font-body text-sm leading-snug text-ink"><CircleCheck class="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />{text[tip]}</li>
					{/each}
				</ul>
			</div>
			<p class="m-0 mt-auto text-center font-body text-xs text-muted">{text['call.demo']}</p>
		</aside>
	{/if}

	{#if showChat}
		<!-- Messages: the chat and the box to write in -->
		<section class={CARD} aria-label={text['chat.title']}>
			<header class="flex flex-wrap items-center justify-between gap-3">
				<h2 class={HEADING}>
					{text['chat.title']}
					{#if messages.length > 0}<span data-chat-count class="ml-1.5 rounded-full bg-mist px-2 py-0.5 font-body text-xs font-medium text-brand">{messages.length}</span>{/if}
				</h2>
				{#if messages.length > 0}
					<button type="button" data-chat-clear onclick={() => askFor({ kind: 'chat.clear' })} class={DANGER_GHOST}><Trash2 class="size-3.5" aria-hidden="true" />{text['chat.clear']}</button>
				{/if}
			</header>

			<ul bind:this={chatList} class="m-0 flex max-h-96 min-h-56 list-none flex-col gap-3 overflow-y-auto rounded-2xl bg-mist/40 p-3 xs:p-4" aria-live="polite">
				{#each messages as message (message.id)}
					{@const mine = message.from === role}
					<li data-chat-message data-from={message.from} class={['group flex max-w-[88%] items-end gap-1.5', mine ? 'flex-row-reverse self-end' : 'self-start']}>
						<div class={['min-w-0 px-4 py-2.5 font-body text-sm shadow-sm', mine ? 'rounded-2xl rounded-br-md bg-brand text-surface' : 'rounded-2xl rounded-bl-md bg-surface text-ink']}>
							<span class="wrap-break-word whitespace-pre-wrap">{message.text}</span>
							<span class={['mt-1 block text-[0.7rem]', mine ? 'text-surface/80' : 'text-muted']}>{mine ? text['chat.you'] : otherParty} &middot; {dateFormat.format(message.at)}</span>
						</div>
						<button type="button" data-chat-delete onclick={() => askFor({ kind: 'chat.delete', id: message.id })} class="{ICON_BUTTON} opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
							<Trash2 class="size-4" aria-hidden="true" /><span class="sr-only">{text['chat.delete']}</span>
						</button>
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
						rows="2"
						placeholder={text['chat.placeholder']}
						class="min-w-0 flex-1 resize-none border-0 bg-transparent px-2 py-1.5 font-body text-sm text-ink outline-none placeholder:text-muted"
					></textarea>
					<button type="button" data-chat-voice aria-pressed={listening} onclick={toggleVoice} class="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-card-border bg-transparent text-brand transition hover:bg-mist/60 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-surface">
						<Mic class="size-4" aria-hidden="true" /><span class="sr-only">{listening ? text['chat.voice.stop'] : text['chat.voice.start']}</span>
					</button>
					<button type="submit" data-chat-send class="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-brand text-surface transition hover:bg-feature">
						<SendHorizontal class="size-4" aria-hidden="true" /><span class="sr-only">{text['chat.send']}</span>
					</button>
				</div>
				{#if listening}<p role="status" class="m-0 font-body text-xs font-medium text-brand">{text['chat.voice.listening']}</p>{/if}
			</form>
		</section>
	{/if}
</div>

<ConfirmModal
	name="consult"
	bind:open={askOpen}
	title={ask ? text[`${ask.kind}.title`] : ''}
	message={ask ? text[`${ask.kind}.message`] : ''}
	confirmLabel={text['confirm.yes']}
	cancelLabel={text['confirm.no']}
	onconfirm={confirmAsk}
/>
