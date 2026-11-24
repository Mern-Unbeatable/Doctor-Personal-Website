<script lang="ts">
	import { Mic, MicOff, PhoneOff, User, Video, VideoOff } from '@lucide/svelte';
	import { fillTemplate } from '../../lib/auth-ui/format';
	import { endCall, formatDuration, initialCall, markConnected, startCall, toggleCamera, toggleMic, type CallMode, type CallRecord } from '../../lib/portal/call';
	import type { PortalText } from '../../lib/portal/text';

	/**
	 * The call screen that opens over the chat when the phone or the video icon at the top of it is pressed, like a messaging
	 * app. MOCK: the states are real (connecting, live with a timer, microphone and camera switches, ended), but no sound or
	 * picture is sent (see lib/portal/call.ts). Ending a call hands the record of it to the page, which keeps it.
	 */
	interface Props {
		text: PortalText;
		/** The kind of call to start; null when there is no call. Setting it starts a call. */
		mode: CallMode | null;
		/** The name of the person on the other side. */
		name: string;
		onEnd: (record: CallRecord | null) => void;
		/** The screen can go: the call has ended and its last words were shown. */
		onClose: () => void;
	}

	let { text, mode, name, onEnd, onClose }: Props = $props();

	const CONNECT_DELAY_MS = 1200;
	const ENDED_SHOWN_MS = 900;
	const TICK_MS = 1000;
	const MS_PER_SECOND = 1000;
	const ROUND =
		'grid size-14 cursor-pointer place-items-center rounded-full border-0 bg-surface/20 text-surface backdrop-blur-sm transition hover:bg-surface/35 aria-pressed:bg-surface aria-pressed:text-brand disabled:cursor-not-allowed disabled:opacity-40';

	let dialog = $state<HTMLDialogElement>();
	let call = $state(initialCall());
	let now = $state(Date.now());

	const inCall = $derived(call.status === 'in-call');
	const elapsed = $derived(inCall && call.startedAt !== undefined ? Math.max(0, Math.floor((now - call.startedAt) / MS_PER_SECOND)) : 0);
	const statusText = $derived(fillTemplate(text[`call.status.${call.status}`], { duration: formatDuration(elapsed) }));

	// Setting a mode opens the screen and starts the call; clearing it closes the screen.
	$effect(() => {
		if (!dialog) return;
		if (mode && !dialog.open) {
			call = startCall(initialCall(), mode);
			dialog.showModal();
		} else if (!mode && dialog.open) dialog.close();
	});

	// The page behind the screen does not scroll.
	$effect(() => {
		if (!mode) return;
		const before = document.documentElement.style.overflow;
		document.documentElement.style.overflow = 'hidden';
		return () => (document.documentElement.style.overflow = before);
	});

	// A call connects a moment after it starts.
	$effect(() => {
		if (call.status !== 'connecting') return;
		const timer = setTimeout(() => (call = markConnected(call, Date.now())), CONNECT_DELAY_MS);
		return () => clearTimeout(timer);
	});

	// The timer ticks once a second while the call is live.
	$effect(() => {
		if (call.status !== 'in-call') return;
		const timer = setInterval(() => (now = Date.now()), TICK_MS);
		return () => clearInterval(timer);
	});

	// Once the call has ended, its last words stay a moment and then the screen goes.
	$effect(() => {
		if (call.status !== 'ended') return;
		const timer = setTimeout(onClose, ENDED_SHOWN_MS);
		return () => clearTimeout(timer);
	});

	function finish() {
		if (call.status === 'ended' || call.status === 'idle') return;
		const { state, record } = endCall(call, Date.now(), text['call.doctor']);
		call = state;
		onEnd(record);
	}
</script>

<dialog
	bind:this={dialog}
	data-call-dialog
	aria-label={name}
	oncancel={(event) => {
		event.preventDefault();
		finish();
	}}
	class="m-0 hidden h-dvh max-h-none w-dvw max-w-none border-0 bg-linear-to-br from-feature to-brand p-0 text-surface open:flex open:flex-col backdrop:bg-ink/60"
>
	<span class="pointer-events-none absolute -left-16 -top-16 size-72 rounded-full bg-surface/10 blur-3xl" aria-hidden="true"></span>
	<span class="pointer-events-none absolute -bottom-20 -right-12 size-80 rounded-full bg-surface/10 blur-3xl" aria-hidden="true"></span>

	<div class="relative flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
		<span class={['grid size-28 place-items-center rounded-full bg-surface/15 shadow-[0_0_60px_rgb(255_255_255/0.2)] ring-4 sm:size-32', inCall ? 'ring-emerald-400/70 motion-safe:animate-pulse' : 'ring-surface/25']} aria-hidden="true">
			<User class="size-12" strokeWidth={1.5} />
		</span>
		<h2 class="m-0 font-display text-2xl font-semibold">{name}</h2>
		<p data-call-status data-status={call.status} role="status" class="m-0 inline-flex items-center gap-2 rounded-full bg-ink/25 px-3.5 py-1.5 font-body text-sm font-medium backdrop-blur-sm">
			<span class={['size-2 rounded-full', inCall ? 'bg-emerald-400 motion-safe:animate-pulse' : call.status === 'connecting' ? 'bg-amber-300 motion-safe:animate-pulse' : 'bg-surface/50']} aria-hidden="true"></span>
			{statusText}
		</p>
		{#if inCall && call.mode === 'video' && !call.camera}<p class="m-0 font-body text-sm text-surface/85">{text['call.cameraOff']}</p>{/if}
		{#if inCall && !call.mic}<p class="m-0 inline-flex items-center gap-1.5 rounded-full bg-red-600/90 px-3 py-1 font-body text-xs font-medium"><MicOff class="size-3.5" aria-hidden="true" />{text['call.micOff']}</p>{/if}
	</div>

	<div class="relative flex flex-col items-center gap-4 pb-10">
		<div class="flex items-center justify-center gap-5">
			<button type="button" data-call-mic aria-pressed={call.mic} disabled={!inCall} onclick={() => (call = toggleMic(call))} class={ROUND}>
				{#if call.mic}<Mic class="size-6" aria-hidden="true" />{:else}<MicOff class="size-6" aria-hidden="true" />{/if}
				<span class="sr-only">{call.mic ? text['call.mic.mute'] : text['call.mic.unmute']}</span>
			</button>
			{#if call.mode === 'video'}
				<button type="button" data-call-camera aria-pressed={call.camera} disabled={!inCall} onclick={() => (call = toggleCamera(call))} class={ROUND}>
					{#if call.camera}<Video class="size-6" aria-hidden="true" />{:else}<VideoOff class="size-6" aria-hidden="true" />{/if}
					<span class="sr-only">{call.camera ? text['call.camera.off'] : text['call.camera.on']}</span>
				</button>
			{/if}
			<button type="button" data-call-end onclick={finish} class="grid size-14 cursor-pointer place-items-center rounded-full border-0 bg-red-600 text-surface transition hover:bg-red-700">
				<PhoneOff class="size-6" aria-hidden="true" />
				<span class="sr-only">{text['call.end']}</span>
			</button>
		</div>
		<p class="m-0 font-body text-xs text-surface/80">{text['call.demo']}</p>
	</div>
</dialog>
