<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import { Mic, MicOff, Phone, PhoneOff, User, Video, VideoOff } from '@lucide/svelte';
	import { isApiError } from '../../lib/api/client';
	import { fillTemplate } from '../../lib/auth-ui/format';
	import { endCall, formatDuration, initialCall, markConnected, startCall, toggleCamera, toggleMic, type CallMode, type CallRecord } from '../../lib/portal/call';
	import { discardPrimedMedia, primeCallMedia, stopCallMedia, takePrimedMedia, unlockCallAudio } from '../../lib/portal/call-media';
	import { connectLiveCall, type LiveCall } from '../../lib/portal/live-call';
	import type { PortalText } from '../../lib/portal/text';

	/**
	 * The call screen that opens over the chat when the phone or the video icon at the top of it is pressed.
	 * With `prepare`, the audio and video buttons join the LiveKit room from POST /api/messages/call.
	 * Without it, only the screen states run (connecting, a timer, mute, ended) and nothing is sent.
	 */
	interface Props {
		text: PortalText;
		/** The kind of call to start; null when there is no call. Setting it starts a call. */
		mode: CallMode | null;
		/** Each press of the phone or video icon. The same kind can start again after the last call. */
		run?: number;
		/** The name of the person on the other side. */
		name: string;
		/** Fetches the LiveKit url and token for this call. Absent on the demonstration path. */
		prepare?: (mode: CallMode) => Promise<{ url: string; token: string; kind: CallMode }>;
		/** Someone is ringing. The screen waits for Receive, because the microphone can only be asked for on that click. */
		ringing?: boolean;
		/** The person answered, so this is no longer a ring. The other side hanging up is then handled by the room. */
		onAnswer?: () => void;
		onEnd: (record: CallRecord | null) => void;
		/** The screen can go: the call has ended and its last words were shown. */
		onClose: () => void;
	}

	let { text, mode, name, prepare, ringing = false, run = 0, onAnswer, onEnd, onClose }: Props = $props();

	const CONNECT_DELAY_MS = 1200;
	const ENDED_SHOWN_MS = 900;
	const TICK_MS = 1000;
	const MS_PER_SECOND = 1000;
	const ROUND =
		'grid size-12 min-[375px]:size-14 cursor-pointer place-items-center rounded-full border-0 bg-surface/20 text-surface backdrop-blur-sm transition hover:bg-surface/35 aria-pressed:bg-surface aria-pressed:text-brand disabled:cursor-not-allowed disabled:opacity-40';

	let dialog = $state<HTMLDialogElement>();
	let call = $state(initialCall());
	let now = $state(Date.now());
	let note = $state('');
	let seeing = $state(false);
	let remoteVideo = $state<HTMLVideoElement>();
	let remoteAudio = $state<HTMLMediaElement>();
	let localVideo = $state<HTMLVideoElement>();
	let session = $state<LiveCall | null>(null);
	/** The call API is not on this server, so the screen runs on its own, the way the demonstration does. */
	let demoFallback = $state(false);
	/** An incoming call stays here until Receive is pressed. */
	let waiting = $state(false);
	/** The microphone already allowed on the click, before the screen covers the page. */
	let keptMedia: MediaStream | null = null;
	let mediaDecided = false;
	/** Bumps when the screen closes, so a ticket that arrives late is not joined. */
	let generation = 0;
	/** True while this call is already asking the browser for the microphone and camera. */
	let opening = false;
	/** The `run` this screen already started, so a redraw does not join the room twice. */
	let activeAttempt = -1;

	onDestroy(() => dropSession());

	const devicesReady = (stream: MediaStream | null, kind: CallMode) => Boolean(stream?.getAudioTracks().length) && (kind !== 'video' || Boolean(stream?.getVideoTracks().length));

	const inCall = $derived(call.status === 'in-call');
	const shownStatus = $derived(waiting ? text['call.incoming'] : note || statusText);
	const elapsed = $derived(inCall && call.startedAt !== undefined ? Math.max(0, Math.floor((now - call.startedAt) / MS_PER_SECOND)) : 0);
	const statusText = $derived(fillTemplate(text[`call.status.${call.status}`], { duration: formatDuration(elapsed) }));

	function dropSession() {
		generation += 1;
		session?.stop();
		session = null;
		seeing = false;
		stopCallMedia(keptMedia);
		keptMedia = null;
		mediaDecided = false;
	}

	const routeMissing = (caught: unknown) => isApiError(caught) && (caught.status === 0 || caught.status === 404);

	function problemText(caught: unknown): string {
		const raw = isApiError(caught) && caught.message ? caught.message : caught instanceof Error && caught.message ? caught.message : '';
		if (/permission denied|notallowed|not allowed/i.test(raw)) return text['call.mic.blocked'];
		return raw || text['call.failed'];
	}

	async function beginLive(asked: CallMode) {
		const mine = generation;
		const media = mediaDecided ? keptMedia : await takePrimedMedia(asked);
		mediaDecided = false;
		keptMedia = null;
		if (mine !== generation) {
			stopCallMedia(media);
			return;
		}
		// The other person is not rung until the microphone (and the camera, for video) is actually open.
		if (!devicesReady(media, asked)) {
			stopCallMedia(media);
			note = text['call.mic.blocked'];
			return;
		}
		try {
			const ticket = await prepare?.(asked);
			if (mine !== generation) {
				stopCallMedia(media);
				return;
			}
			if (!ticket?.url || !ticket.token) {
				demoFallback = true;
				stopCallMedia(media);
				return;
			}
			// Keep the microphone and camera from the click. LiveKit sends those tracks; it does not ask the browser again.
			let timed = false;
			const live = await connectLiveCall(ticket.url, ticket.token, ticket.kind, () => finish(), () => {
				if (mine !== generation || timed) return;
				timed = true;
				call = markConnected({ ...call, mode: ticket.kind, mic: true, camera: ticket.kind === 'video' }, Date.now());
			}, media);
			if (mine !== generation) {
				live.stop();
				return;
			}
			session = live;
			// The camera and microphone are already open. The clock stays off until the other person joins.
			if (call.status === 'connecting') call = { ...call, mode: ticket.kind, mic: true, camera: ticket.kind === 'video' };
			await tick();
			if (mine !== generation) {
				live.stop();
				return;
			}
			if (remoteVideo && remoteAudio) live.attach(remoteVideo, remoteAudio, localVideo ?? null, () => (seeing = true));
		} catch (caught) {
			if (mine !== generation) return;
			discardPrimedMedia();
			if (routeMissing(caught)) {
				stopCallMedia(keptMedia);
				keptMedia = null;
				mediaDecided = false;
				demoFallback = true;
				return;
			}
			// Stay on the screen. Closing at once made a failed call look like it had never opened.
			note = problemText(caught);
		}
	}

	// Setting a mode opens the screen and starts the call; clearing it closes the screen.
	// `run` changes on every phone or video press, so the same kind can be joined again.
	// An outgoing call asks for the microphone before the screen opens, so the browser prompt is not hidden behind it.
	$effect(() => {
		if (!dialog) return;
		const attempt = run;
		if (!mode) {
			opening = false;
			activeAttempt = -1;
			if (dialog.open) {
				dropSession();
				dialog.close();
			}
			return;
		}
		if (activeAttempt === attempt) return;
		activeAttempt = attempt;
		const asked = mode;
		const incoming = ringing;
		if (dialog.open) dropSession();
		opening = true;
		void (async () => {
			const mine = prepare && !incoming ? await takePrimedMedia(asked) : null;
			if (!dialog || mode !== asked || activeAttempt !== attempt) {
				opening = false;
				stopCallMedia(mine);
				return;
			}
			keptMedia = mine;
			mediaDecided = Boolean(prepare && !incoming);
			note = '';
			seeing = false;
			demoFallback = false;
			waiting = incoming;
			call = startCall(initialCall(), asked);
			if (!dialog.open) dialog.show();
			opening = false;
			if (prepare && !incoming) void beginLive(asked);
		})();
	});

	// The local video element is drawn after the session exists. Attach the camera again when it appears.
	$effect(() => {
		if (!session || !localVideo || call.mode !== 'video' || !call.camera) return;
		session.attachLocal(localVideo);
	});

	// The page behind the screen does not scroll.
	$effect(() => {
		if (!mode) return;
		const before = document.documentElement.style.overflow;
		document.documentElement.style.overflow = 'hidden';
		return () => (document.documentElement.style.overflow = before);
	});

	// Without a LiveKit ticket, a call connects a moment after it starts.
	$effect(() => {
		if (waiting || (prepare && !demoFallback) || call.status !== 'connecting') return;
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

	/**
	 * The browser will not show Allow while this screen is a modal on top of the page.
	 * Close it, ask in this click, then open the screen again.
	 */
	async function askInThisClick() {
		if (!mode || !dialog) return;
		const asked = mode;
		const mine = generation;
		opening = true;
		unlockCallAudio();
		if (waiting) onAnswer?.();
		// A modal covers the browser's Allow prompt. Close it, then ask in this same click.
		if (dialog.open) dialog.close();
		primeCallMedia(asked);
		const media = await takePrimedMedia(asked);
		if (mine !== generation || mode !== asked || !dialog) {
			opening = false;
			stopCallMedia(media);
			return;
		}
		keptMedia = media;
		mediaDecided = true;
		waiting = false;
		note = '';
		if (!dialog.open) dialog.show();
		await tick();
		opening = false;
		if (!devicesReady(media, asked)) {
			stopCallMedia(media);
			keptMedia = null;
			note = text['call.mic.blocked'];
			return;
		}
		if (prepare) void beginLive(asked);
	}

	/** Receive is a real click, so the browser can ask for the microphone and the camera. */
	function receive() {
		void askInThisClick();
	}

	function allowDevices() {
		void askInThisClick();
	}

	function decline() {
		dropSession();
		waiting = false;
		onEnd(null);
		onClose();
	}

	function finish() {
		if (call.status === 'ended' || call.status === 'idle') return;
		dropSession();
		const { state, record } = endCall(call, Date.now(), name);
		call = state;
		onEnd(record);
	}

	async function setMic() {
		const next = toggleMic(call);
		call = next;
		try {
			await session?.setMic(next.mic);
		} catch {
			call = toggleMic(next);
		}
	}

	async function setCamera() {
		const next = toggleCamera(call);
		call = next;
		try {
			await session?.setCamera(next.camera);
		} catch {
			call = toggleCamera(next);
		}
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
	onkeydown={(event) => {
		if (event.key !== 'Escape') return;
		event.preventDefault();
		finish();
	}}
	class="fixed inset-0 z-[80] m-0 hidden h-[100dvh] max-h-[100dvh] w-full max-w-full overflow-hidden border-0 bg-linear-to-br from-feature to-brand p-0 text-surface open:flex open:flex-col"
>
	<span class="pointer-events-none absolute -left-16 -top-16 size-72 rounded-full bg-surface/10 blur-3xl" aria-hidden="true"></span>
	<span class="pointer-events-none absolute -bottom-20 -right-12 size-80 rounded-full bg-surface/10 blur-3xl" aria-hidden="true"></span>

	<video bind:this={remoteVideo} data-call-remote autoplay playsinline class={['absolute inset-0 size-full object-cover', seeing ? '' : 'hidden']}></video>
	<audio bind:this={remoteAudio} data-call-audio autoplay class="pointer-events-none absolute size-0 opacity-0"></audio>
	<video bind:this={localVideo} data-call-local autoplay playsinline muted class={['absolute right-3 bottom-44 z-10 aspect-[3/4] w-16 rounded-2xl object-cover ring-2 ring-surface/40 min-[375px]:w-20 min-[425px]:w-28 min-[768px]:bottom-48 min-[768px]:w-36', call.mode === 'video' && call.camera && (inCall || session) ? '' : 'hidden']}></video>
	<div class="relative flex min-h-0 w-full min-w-0 flex-1 flex-col items-center justify-center px-4">
		{#if !seeing}
			<span class={['grid size-20 place-items-center rounded-full bg-surface/15 shadow-[0_0_60px_rgb(255_255_255/0.2)] ring-4 min-[375px]:size-24 min-[768px]:size-28 min-[1024px]:size-32', inCall ? 'ring-emerald-400/70 motion-safe:animate-pulse' : 'ring-surface/25']} aria-hidden="true">
				<User class="size-10 min-[768px]:size-12" strokeWidth={1.5} />
			</span>
		{/if}
	</div>

	<div class="relative z-10 flex w-full min-w-0 flex-col items-center gap-3 bg-linear-to-t from-ink/55 to-transparent px-4 pt-10 pb-[max(1.25rem,env(safe-area-inset-bottom))] min-[768px]:gap-4 min-[768px]:pb-10">
		<h2 class="m-0 max-w-full truncate font-display text-xl font-semibold min-[425px]:text-2xl">{name}</h2>
		<p data-call-status data-status={waiting ? 'incoming' : call.status} role="status" class="m-0 flex w-full max-w-[16rem] flex-wrap items-center justify-center gap-2 text-pretty rounded-2xl bg-ink/25 px-3 py-1.5 text-center font-body text-xs font-medium backdrop-blur-sm min-[375px]:max-w-xs min-[375px]:text-sm min-[768px]:max-w-sm">
			<span class={['size-2 rounded-full', inCall ? 'bg-emerald-400 motion-safe:animate-pulse' : waiting || call.status === 'connecting' ? 'bg-amber-300 motion-safe:animate-pulse' : 'bg-surface/50']} aria-hidden="true"></span>
			{shownStatus}
		</p>
		{#if inCall && call.mode === 'video' && !call.camera}<p class="m-0 font-body text-sm text-surface/85">{text['call.cameraOff']}</p>{/if}
		{#if inCall && !call.mic}<p class="m-0 inline-flex items-center gap-1.5 rounded-full bg-red-600/90 px-3 py-1 font-body text-xs font-medium"><MicOff class="size-3.5" aria-hidden="true" />{text['call.micOff']}</p>{/if}
		{#if waiting}
			<div class="flex max-w-full flex-wrap items-center justify-center gap-3 min-[375px]:gap-5">
				<button type="button" data-call-decline onclick={decline} class="inline-flex cursor-pointer items-center gap-2 rounded-full border-0 bg-red-600 px-5 py-3 font-body text-sm font-medium text-surface transition hover:bg-red-700">
					<PhoneOff class="size-5" aria-hidden="true" />{text['call.decline']}
				</button>
				<button type="button" data-call-receive onclick={receive} class="inline-flex cursor-pointer items-center gap-2 rounded-full border-0 bg-emerald-500 px-5 py-3 font-body text-sm font-medium text-surface transition hover:bg-emerald-600">
					<Phone class="size-5" aria-hidden="true" />{text['call.receive']}
				</button>
			</div>
		{:else}
		<div class="flex max-w-full flex-wrap items-center justify-center gap-3 min-[375px]:gap-5">
			<button type="button" data-call-mic aria-pressed={call.mic} disabled={!inCall && !session} onclick={setMic} class={ROUND}>
				{#if call.mic}<Mic class="size-6" aria-hidden="true" />{:else}<MicOff class="size-6" aria-hidden="true" />{/if}
				<span class="sr-only">{call.mic ? text['call.mic.mute'] : text['call.mic.unmute']}</span>
			</button>
			{#if call.mode === 'video'}
				<button type="button" data-call-camera aria-pressed={call.camera} disabled={!inCall && !session} onclick={setCamera} class={ROUND}>
					{#if call.camera}<Video class="size-6" aria-hidden="true" />{:else}<VideoOff class="size-6" aria-hidden="true" />{/if}
					<span class="sr-only">{call.camera ? text['call.camera.off'] : text['call.camera.on']}</span>
				</button>
			{/if}
			<button type="button" data-call-end onclick={finish} class="grid size-12 min-[375px]:size-14 cursor-pointer place-items-center rounded-full border-0 bg-red-600 text-surface transition hover:bg-red-700">
				<PhoneOff class="size-6" aria-hidden="true" />
				<span class="sr-only">{text['call.end']}</span>
			</button>
		</div>
		{#if note === text['call.mic.blocked']}
			<button type="button" data-call-allow onclick={allowDevices} class="max-w-full cursor-pointer rounded-full border-0 bg-surface px-4 py-2.5 text-center font-body text-sm font-medium text-brand transition hover:bg-mist min-[375px]:px-5">{text['call.allow']}</button>
		{/if}
		{#if !prepare}<p class="m-0 font-body text-xs text-surface/80">{text['call.demo']}</p>{/if}
		{/if}
	</div>
</dialog>
