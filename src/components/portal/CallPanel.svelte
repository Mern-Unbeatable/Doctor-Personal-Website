<script lang="ts">
	import { fillTemplate } from '../../lib/auth-ui/format';
	import { appendCall, endCall, formatDuration, initialCall, markConnected, sendMessage, startCall, toggleCamera, toggleMic, type CallMode, type CallRecord, type ChatMessage } from '../../lib/portal/call';
	import type { Locale } from '../../lib/i18n/locale';
	import type { PortalText } from '../../lib/portal/text';

	/**
	 * Video and audio call screen, voice-to-text button and message box. MOCK: the states are real, but no sound or
	 * picture is sent and no speech is recognised (see lib/portal/call.ts).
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
	}

	let { text, locale, role, partner, calls, messages, onCalls, onMessages }: Props = $props();

	const CONNECT_DELAY_MS = 1200;
	const TICK_MS = 1000;
	const MS_PER_SECOND = 1000;
	/** The history shows this many latest calls; the rest wait behind "Show more". */
	const RECENT_CALLS = 3;
	const CONTROL = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-3.5 py-2 font-body text-sm font-medium text-brand transition hover:bg-mist/60 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-surface disabled:cursor-not-allowed disabled:opacity-40';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-4 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-40';

	let call = $state(initialCall());
	let now = $state(Date.now());
	let draft = $state('');
	let listening = $state(false);
	let showAllCalls = $state(false);

	const shownCalls = $derived(showAllCalls ? calls : calls.slice(0, RECENT_CALLS));
	const hiddenCount = $derived(Math.max(0, calls.length - RECENT_CALLS));

	const busy = $derived(call.status === 'connecting' || call.status === 'in-call');
	const elapsed = $derived(call.status === 'in-call' && call.startedAt !== undefined ? Math.max(0, Math.floor((now - call.startedAt) / MS_PER_SECOND)) : 0);
	const dateFormat = $derived(new Intl.DateTimeFormat(text['portal.dateLocale'], { dateStyle: 'medium', timeStyle: 'short' }));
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

	const begin = (mode: CallMode) => (call = startCall(call, mode));

	function finish() {
		const { state, record } = endCall(call, Date.now(), otherParty);
		call = state;
		if (record) onCalls(appendCall(calls, record));
	}

	function send(event: SubmitEvent) {
		event.preventDefault();
		onMessages(sendMessage(messages, draft, role, Date.now()));
		draft = '';
	}

	/** The voice button: a mock. Stopping puts a sample sentence in the box (no speech is recognised). */
	function toggleVoice() {
		if (listening) draft = [draft.trim(), text['chat.voice.sample']].filter(Boolean).join(' ');
		listening = !listening;
	}

	const modeLabel = (mode: CallMode) => text[`call.mode.${mode}`];
</script>

<div data-call-panel class="grid min-w-0 gap-6 min-[1200px]:grid-cols-2">
	<section class="flex min-w-0 flex-col gap-4 rounded-2xl border border-card-border/40 bg-surface/70 p-4 xs:p-5" aria-label={text['call.title']}>
		<h2 class="m-0 font-display text-lg font-semibold text-ink">{text['call.title']}</h2>

		<div class="grid aspect-video min-w-0 place-items-center overflow-hidden rounded-xl bg-feature text-surface">
			{#if call.status === 'in-call' && call.mode === 'video' && call.camera}
				<span class="font-display text-xl">{otherParty}</span>
			{:else if call.status === 'in-call' && call.mode === 'video'}
				<span class="font-body text-sm">{text['call.cameraOff']}</span>
			{:else if call.status === 'in-call'}
				<span class="font-display text-xl">{otherParty}</span>
			{:else}
				<span class="font-body text-sm">{otherParty}</span>
			{/if}
		</div>

		<p data-call-status data-status={call.status} role="status" class="m-0 font-body text-sm font-medium text-ink">{statusText}</p>
		{#if call.status === 'in-call' && !call.mic}<p class="m-0 font-body text-xs text-muted">{text['call.micOff']}</p>{/if}

		{#if !busy}
			<div class="flex flex-wrap gap-2">
				<button type="button" data-call-start="video" onclick={() => begin('video')} class={PRIMARY}>{text['call.startVideo']}</button>
				<button type="button" data-call-start="audio" onclick={() => begin('audio')} class={PRIMARY}>{text['call.startAudio']}</button>
			</div>
		{:else}
			<div class="flex flex-wrap gap-2">
				<button type="button" data-call-start="video" disabled class={PRIMARY}>{text['call.startVideo']}</button>
				<button type="button" data-call-start="audio" disabled class={PRIMARY}>{text['call.startAudio']}</button>
			</div>
			<div class="flex flex-wrap gap-2">
				<button type="button" data-call-mic aria-pressed={call.mic} disabled={call.status !== 'in-call'} onclick={() => (call = toggleMic(call))} class={CONTROL}>{call.mic ? text['call.mic.mute'] : text['call.mic.unmute']}</button>
				{#if call.mode === 'video'}
					<button type="button" data-call-camera aria-pressed={call.camera} disabled={call.status !== 'in-call'} onclick={() => (call = toggleCamera(call))} class={CONTROL}>{call.camera ? text['call.camera.off'] : text['call.camera.on']}</button>
				{/if}
				<button type="button" data-call-end onclick={finish} class="cursor-pointer rounded-lg border border-red-300 bg-transparent px-3.5 py-2 font-body text-sm font-medium text-red-700 transition hover:bg-red-50">{text['call.end']}</button>
			</div>
		{/if}
		<p class="m-0 font-body text-xs text-muted">{text['call.demo']}</p>

		<div class="flex flex-col gap-3 border-t border-card-border/40 pt-4" data-call-history>
			<h3 class="m-0 font-display text-base font-semibold text-ink">{text['call.history']}</h3>
			<ul class="m-0 flex max-h-72 list-none flex-col gap-2 overflow-y-auto p-0">
				{#each shownCalls as record (record.id)}
					<li data-call-record data-mode={record.mode} class="flex items-center justify-between gap-3 rounded-xl border border-card-border/40 bg-surface px-3.5 py-2.5 font-body text-sm text-ink">
						<span class="flex min-w-0 flex-col">
							<span class="font-medium">{modeLabel(record.mode)} &middot; {record.with}</span>
							<span class="text-xs text-muted">{dateFormat.format(record.startedAt)}</span>
						</span>
						<span class="shrink-0 rounded-full bg-mist px-2.5 py-0.5 text-xs font-medium text-brand">{formatDuration(record.durationSec)}</span>
					</li>
				{:else}
					<li class="font-body text-sm text-muted">{text['call.history.empty']}</li>
				{/each}
			</ul>
			{#if hiddenCount > 0 || showAllCalls}
				<button type="button" data-call-history-toggle aria-expanded={showAllCalls} onclick={() => (showAllCalls = !showAllCalls)} class="cursor-pointer self-start rounded-lg border border-card-border bg-transparent px-3.5 py-2 font-body text-sm font-medium text-brand transition hover:bg-mist/60">
					{showAllCalls ? text['call.history.less'] : fillTemplate(text['call.history.more'], { count: String(hiddenCount) })}
				</button>
			{/if}
		</div>
	</section>

	<section class="flex min-w-0 flex-col gap-4 rounded-2xl border border-card-border/40 bg-surface/70 p-4 xs:p-5" aria-label={text['chat.title']}>
		<h2 class="m-0 font-display text-lg font-semibold text-ink">{text['chat.title']}</h2>
		<ul class="m-0 flex max-h-80 min-h-40 list-none flex-col gap-2 overflow-y-auto p-0" aria-live="polite">
			{#each messages as message (message.id)}
				<li data-chat-message data-from={message.from} class={['max-w-[85%] rounded-xl px-3.5 py-2 font-body text-sm', message.from === role ? 'self-end bg-brand text-surface' : 'self-start bg-mist text-ink']}>
					<span class="wrap-break-word">{message.text}</span>
					<span class={['mt-1 block text-[0.7rem]', message.from === role ? 'text-surface/80' : 'text-muted']}>{message.from === role ? text['chat.you'] : otherParty} &middot; {dateFormat.format(message.at)}</span>
				</li>
			{:else}
				<li class="font-body text-sm text-muted">{text['chat.empty']}</li>
			{/each}
		</ul>
		<form onsubmit={send} class="flex flex-col gap-2">
			<label class="sr-only" for="chat-input-{role}">{text['chat.placeholder']}</label>
			<textarea id="chat-input-{role}" data-chat-input bind:value={draft} rows="2" placeholder={text['chat.placeholder']} class="w-full resize-none rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20"></textarea>
			{#if listening}<p role="status" class="m-0 font-body text-xs font-medium text-brand">{text['chat.voice.listening']}</p>{/if}
			<div class="flex flex-wrap gap-2">
				<button type="submit" data-chat-send class={PRIMARY}>{text['chat.send']}</button>
				<button type="button" data-chat-voice aria-pressed={listening} onclick={toggleVoice} class={CONTROL}>{listening ? text['chat.voice.stop'] : text['chat.voice.start']}</button>
			</div>
		</form>
	</section>
</div>
