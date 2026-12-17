<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { ArrowLeft, MessageCircle, Paperclip, Search } from '@lucide/svelte';
	import { clearConversation, fetchProfile, findConversation, incomingMessageCall, listPatientDocuments, readConversation, readDoctorInbox, sendChatMessage, startMessageCall, toChatMessage, updateProfile } from '../../lib/api/api';
	import { setBackendUrl } from '../../lib/api/backend';
	import { openMessageSocket, type MessageSocket } from '../../lib/api/message-socket';
	import { authStore, liveToken } from '../../lib/state/auth';
	import CallOverlay from '../portal/CallOverlay.svelte';
	import ChatPanel from '../portal/ChatPanel.svelte';
	import { callerIsSelf, type CallMode, type ChatMessage } from '../../lib/portal/call';
	import { showToast } from '../../lib/ui/toast';
	import { toCareDocument, withDocumentCards } from '../../lib/patients/documents';
	import type { PatientDocument } from '../../lib/portal/documents';
	import { samePhone } from '../../lib/portal/patient';
	import { PORTAL_CHANGED_EVENT, PORTAL_STORAGE_KEY, loadPortal, savePortal, withCall, withMessages, type PortalData } from '../../lib/portal/store';
	import { PORTAL_EN } from '../../lib/portal/text';
	import { hasUnreadMessage, readThread, threadMessages, threadsOf, withThread } from '../../lib/portal/threads';

	/**
	 * The doctor's chats, one per patient, like a messaging app: the patients who have written are on the left (the newest
	 * first, with a number for what is new), the chat with the one that is open is on the right. A patient shows up when
	 * they write and stays in the list. The messages are kept in this browser with the rest of the demonstration data (see
	 * lib/portal/store.ts), so a new message from the patient dashboard appears here at once when it is open in the same browser.
	 */
	interface Props {
		/** The patients the clinic knows, to show a name instead of a number. */
		patients: readonly { name: string; phone: string }[];
		/** The separate backend. Empty: the call buttons only show the demonstration screen. */
		backendUrl?: string;
	}

	let { patients, backendUrl = '' }: Props = $props();
	const apiUrl = untrack(() => backendUrl);
	if (apiUrl) setBackendUrl(apiUrl);

	const text = PORTAL_EN;
	const PHONE_WIDTH = '(min-width: 80rem)';
	const BUTTON = 'inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-card-border bg-transparent px-3 py-1.5 font-body text-xs font-medium text-brand transition hover:bg-mist/60';
	const SHORT_DATE = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });

	let data = $state<PortalData>(loadPortal(localStorage));
	/** The call that is going on, if any: started with the phone or video icon at the top of the chat. */
	let callMode = $state<CallMode | null>(null);
	/** Each press starts a call, including a second video call after the first one ended. */
	let callRun = $state(0);
	/** True when a patient is ringing, so the screen waits for Receive. */
	let ringing = $state(false);
	/** Set when a call is ringing this doctor, so the answer joins that conversation. */
	let answeredId = $state<string | null>(null);
	let answeredName = $state('');
	/** This doctor's name, so a call they just placed is not shown as a new incoming call. */
	let selfName = $state(authStore.getState().user?.name ?? '');
	/** The ring that was just declined. A new call has a different room. */
	let quietRoom = '';
	let shownRoom = '';
	/** Document cards already in the chat when it was cleared. They stay in Documents, not in this thread. */
	let hiddenDocs = $state<string[]>([]);
	/** Bumped when the chat is cleared, so a read that started earlier cannot put the lines back. */
	let chatEpoch = 0;
	let selected = $state<string | null>(new URLSearchParams(window.location.search).get('patient'));

	const nameOf = (phone: string) => patients.find((patient) => samePhone(patient.phone, phone))?.name;
	const localThreads = $derived(threadsOf(data.messages, data.notifications, nameOf));
	/** The doctor's list from GET /api/messages. Empty until that answers. */
	let apiReady = $state(false);
	let inbox = $state<Awaited<ReturnType<typeof readDoctorInbox>>>([]);
	let openLines = $state<ChatMessage[]>([]);
	/** The chat that is open: GET /api/messages/{conversationId}. Sending and clearing use these ids. */
	let loadedChat = $state<{ conversationId: string; patientId: string } | null>(null);
	/** Documents of the open chat, from GET /api/documents?patientId=. Each one is a card in the thread. */
	let chatDocuments = $state<PatientDocument[]>([]);
	let documentsTick = $state(0);
	/** Bumped when the socket server pushes, so the open chat and a ringing call are read again at once. */
	let live = $state(0);
	let messageSocket: MessageSocket | null = null;
	let documentsPhone = '';
	/** A patient opened from the Patients list has no message yet, so they are not in the list until they have one. */
	let query = $state('');
	const rows = $derived(
		apiReady
			? inbox.map((item) => ({
					patient: item.phone,
					name: item.patientName || item.phone,
					initials: item.initials,
					unread: 0,
					last: { text: item.lastMessage, at: Date.parse(item.lastMessageAt) || Date.now(), from: 'patient' as const },
				}))
			: localThreads.map((thread) => ({ patient: thread.patient, name: thread.name, initials: '', unread: thread.unread, last: { text: thread.last.text, at: thread.last.at, from: thread.last.from } })),
	);
	/** The chats that match what was typed in the search box (a name or a part of the number). */
	const shownThreads = $derived(rows.filter((thread) => [thread.name, thread.patient].some((value) => value.toLowerCase().includes(query.trim().toLowerCase()))));
	const isNewChat = $derived(selected !== null && !rows.some((thread) => samePhone(thread.patient, selected ?? '')));
	const current = $derived.by(() => {
		if (selected === null) return null;
		const row = rows.find((thread) => samePhone(thread.patient, selected ?? ''));
		return { patient: selected, name: row?.name ?? nameOf(selected) ?? selected };
	});
	const messages = $derived.by(() => {
		if (selected === null) return [];
		if (!apiReady) return threadMessages(data.messages, selected);
		const local = threadMessages(data.messages, selected);
		const savedCalls = openLines.some((line) => line.call) ? [] : local.filter((message) => message.call);
		const localDocs = local.filter((message) => message.documentId && !chatDocuments.some((doc) => doc.id === message.documentId));
		const seen = new Set(openLines.map((line) => line.id));
		const extras = [...savedCalls, ...localDocs].filter((message) => !seen.has(message.id) && !openLines.some((line) => line.documentId && line.documentId === message.documentId));
		return withDocumentCards([...openLines, ...extras], chatDocuments.filter((doc) => !hiddenDocs.includes(doc.id)), selected);
	});

	const update = (next: PortalData) => {
		data = next;
		savePortal(localStorage, next);
	};

	const initials = (name: string) =>
		name
			.split(/\s+/)
			.filter((part) => /^\p{L}/u.test(part))
			.slice(0, 2)
			.map((part) => part[0])
			.join('')
			.toUpperCase() || '#';

	onMount(() => {
		// On a wide screen the newest chat is open at once; on a phone the list comes first.
		if (selected === null && !apiUrl && window.matchMedia(PHONE_WIDTH).matches && rows[0]) selected = rows[0].patient;
		const reload = () => (data = loadPortal(localStorage));
		const onStorage = (event: StorageEvent) => {
			if (event.key === PORTAL_STORAGE_KEY || event.key === null) reload();
		};
		const onDocuments = () => (documentsTick += 1);
		window.addEventListener(PORTAL_CHANGED_EVENT, reload);
		window.addEventListener('storage', onStorage);
		window.addEventListener('patient-documents-changed', onDocuments);
		return () => {
			window.removeEventListener(PORTAL_CHANGED_EVENT, reload);
			window.removeEventListener('storage', onStorage);
			window.removeEventListener('patient-documents-changed', onDocuments);
		};
	});

	// A chat that is open has been read, also when a new message comes in while it is open.
	$effect(() => {
		if (selected !== null && hasUnreadMessage(data.notifications, selected)) update({ ...data, notifications: [...readThread(data.notifications, selected)] });
	});

	/** A phone or tablet: there an open chat fills the screen. */
	const SMALL_SCREEN = '(max-width: 63.98rem)';
	/** Whether opening the chat added a step to the browser history, so the phone's Back button closes the chat. */
	let chatInHistory = false;

	function openChat(patient: string) {
		selected = patient;
		if (!chatInHistory && window.matchMedia(SMALL_SCREEN).matches) {
			history.pushState({ ...history.state, chatOpen: true }, '');
			chatInHistory = true;
		}
	}

	/** The arrow at the top of the chat (and the phone's Back button) goes back to the chats. */
	function closeChat() {
		if (chatInHistory) history.back();
		else selected = null;
	}

	onMount(() => {
		const onPop = () => {
			if (!chatInHistory) return;
			chatInHistory = false;
			selected = null;
		};
		window.addEventListener('popstate', onPop);
		return () => window.removeEventListener('popstate', onPop);
	});

	// While the chat fills a small screen, the page behind it does not scroll.
	$effect(() => {
		const fills = current !== null && window.matchMedia(SMALL_SCREEN).matches;
		document.documentElement.style.overflow = fills ? 'hidden' : '';
		return () => (document.documentElement.style.overflow = '');
	});

	function placeCall(mode: CallMode) {
		answeredId = null;
		answeredName = '';
		ringing = false;
		callRun += 1;
		callMode = mode;
	}

	function ownNames(): string[] {
		return [authStore.getState().user?.name ?? '', selfName];
	}

	async function prepareCall(mode: CallMode) {
		// A patient can answer only while this profile says the doctor is available.
		if (!answeredId) await updateProfile({ availableForCall: true }).catch(() => undefined);
		const row = selected ? inbox.find((item) => samePhone(item.phone, selected ?? '')) : undefined;
		const conversationId = answeredId ?? loadedChat?.conversationId ?? row?.conversationId ?? (selected ? (await findConversation(selected))?.conversationId : undefined);
		if (!conversationId) throw new Error(text['call.failed']);
		// Phone sends audio. Camera sends video. The answer's url and token join the room.
		const ticket = await startMessageCall({ conversationId, kind: mode });
		const kind = ticket.kind === 'video' ? ('video' as const) : ('audio' as const);
		if (!answeredId) messageSocket?.signal(kind, ticket.conversationId || conversationId);
		return { url: ticket.url, token: ticket.token, kind };
	}

	function applyIncoming(incoming: { conversationId: string; callerName: string; kind: string; room?: string } | null) {
		const mine = incoming ? callerIsSelf(incoming.callerName, ownNames()) : false;
		if (!incoming || mine) {
			if (!incoming) quietRoom = '';
			if (ringing) {
				ringing = false;
				answeredId = null;
				answeredName = '';
				callMode = null;
			}
			return;
		}
		if (quietRoom && incoming.room === quietRoom) return;
		if (callMode && !ringing) return;
		if (ringing && answeredId === incoming.conversationId) return;
		shownRoom = incoming.room ?? '';
		answeredId = incoming.conversationId;
		answeredName = incoming.callerName;
		ringing = true;
		callMode = incoming.kind === 'video' ? 'video' : 'audio';
	}

	function closeCall() {
		const id = loadedChat?.conversationId ?? answeredId;
		if (id) messageSocket?.signal(null, id);
		if (shownRoom) quietRoom = shownRoom;
		ringing = false;
		callMode = null;
	}

	// While this page is open, a patient's call is checked every 3 seconds. A live call stays; a ring ends when they have hung up.
	$effect(() => {
		if (!backendUrl || (callMode && !ringing)) return;
		void live;
		let stop = false;
		void fetchProfile().then((profile) => {
			selfName = profile.profile.fullName;
		}).catch(() => undefined);
		const look = async () => {
			if (stop || (callMode && !ringing)) return;
			try {
				if (!selfName) {
					const profile = await fetchProfile().catch(() => null);
					if (profile?.profile.fullName) selfName = profile.profile.fullName;
				}
				if (ownNames().every((name) => name.trim() === '')) return;
				applyIncoming(await incomingMessageCall());
			} catch {
				// The next look tries again.
			}
		};
		void look();
		const timer = setInterval(() => void look(), 2000);
		return () => {
			stop = true;
			clearInterval(timer);
		};
	});

	// Patients may call only while this page is open, because this is where the call arrives.
	$effect(() => {
		if (!apiUrl || !liveToken()) return;
		void updateProfile({ availableForCall: true }).catch(() => undefined);
		return () => {
			void updateProfile({ availableForCall: false }).catch(() => undefined);
		};
	});

	// The chat list and the open chat. A reply from the patient shows up on the same four seconds as a call.
	$effect(() => {
		if (!apiUrl || !liveToken()) return;
		const phone = selected;
		void documentsTick;
		void live;
		let stop = false;
		const pull = async () => {
			const epoch = chatEpoch;
			try {
				const items = await readDoctorInbox();
				if (stop || epoch !== chatEpoch) return;
				inbox = items;
				apiReady = true;
				if (!phone && window.matchMedia(PHONE_WIDTH).matches && items[0]) {
					selected = items[0].phone;
					return;
				}
				if (!phone) return;
				const item = items.find((row) => samePhone(row.phone, phone));
				if (!item) {
					openLines = [];
					loadedChat = null;
					chatDocuments = [];
					documentsPhone = '';
					return;
				}
				const chat = await readConversation(item.conversationId);
				if (stop || epoch !== chatEpoch) return;
				loadedChat = { conversationId: chat.conversationId, patientId: chat.patientId };
				const extras = openLines.filter((message) => message.documentId || message.call);
				openLines = [...chat.messages.map((line) => toChatMessage(line, 'doctor')), ...extras.filter((message) => !chat.messages.some((line) => line.id === message.id))];
				if (phone !== documentsPhone) {
					chatDocuments = [];
					documentsPhone = phone;
				}
				const records = await listPatientDocuments(chat.patientId).catch(() => null);
				if (stop || !records || selected !== phone) return;
				chatDocuments = records.map((item) => toCareDocument(item, chat.patientName, chat.phone));
			} catch {
				// The list stays as it was.
			}
		};
		void pull();
		const timer = setInterval(() => void pull(), 4000);
		return () => {
			stop = true;
			clearInterval(timer);
		};
	});

	// A push from the socket server reads the same chat again. The four-second read stays for when the socket is quiet.
	$effect(() => {
		if (!apiUrl) return;
		let link: MessageSocket | null = null;
		let stop = false;
		const open = () => {
			if (stop || link || !liveToken()) return;
			link = openMessageSocket(apiUrl, () => {
				live += 1;
			}, (incoming) => applyIncoming(incoming));
			messageSocket = link;
			link.join(untrack(() => loadedChat?.conversationId ?? null));
		};
		open();
		const unsub = authStore.subscribe(() => open());
		return () => {
			stop = true;
			unsub();
			link?.close();
			if (messageSocket === link) messageSocket = null;
		};
	});

	$effect(() => {
		messageSocket?.join(loadedChat?.conversationId ?? null);
	});

	const write = (next: readonly ChatMessage[]) => {
		if (selected === null) return;
		if (!apiReady) {
			update(withMessages(data, withThread(data.messages, selected, next), 'doctor', selected, Date.now()));
			return;
		}
		void applyChat(selected, next);
	};
	/** The message box goes to POST /api/messages. The three-dot menu clears the chat with DELETE. One message has no delete call. */
	async function applyChat(phone: string, next: readonly ChatMessage[]) {
		const item = inbox.find((row) => samePhone(row.phone, phone));
		const conversationId = loadedChat?.conversationId ?? item?.conversationId;
		const patientId = loadedChat?.patientId ?? item?.patientId;
		const textOf = (list: readonly ChatMessage[]) => list.filter((message) => !message.documentId && !message.call);
		const before = textOf(openLines);
		const after = textOf(next);
		if (!conversationId || !patientId) {
			update(withMessages(data, withThread(data.messages, phone, next), 'doctor', phone, Date.now()));
			return;
		}
		if (after.length < before.length && after.length > 0) return;
		if (after.length === 0 && before.length > 0) {
			await clearChat();
			return;
		}
		const known = new Set(before.map((message) => message.id));
		const added = after.filter((message) => !known.has(message.id) && message.text.trim());
		if (added.length === 0) return;
		openLines = [...after, ...next.filter((message) => message.documentId || message.call)];
		let savedId = conversationId;
		for (const message of added) {
			const saved = await sendChatMessage(message.text.trim(), patientId).catch(() => null);
			if (!saved?.message || selected !== phone) continue;
			savedId = saved.conversationId || savedId;
			loadedChat = { conversationId: savedId, patientId };
			openLines = openLines.map((line) => (line.id === message.id ? toChatMessage(saved.message, 'doctor') : line));
		}
		const chat = await readConversation(savedId).catch(() => null);
		if (!chat || selected !== phone) return;
		loadedChat = { conversationId: chat.conversationId, patientId: chat.patientId };
		openLines = [...chat.messages.map((line) => toChatMessage(line, 'doctor')), ...next.filter((message) => (message.documentId || message.call) && !chat.messages.some((line) => line.id === message.id))];
	}

	/** The three-dot menu. DELETE /api/messages/{conversationId}. Document cards from before the clear stay out of this thread. */
	async function clearChat() {
		if (selected === null) return;
		const phone = selected;
		const item = inbox.find((row) => samePhone(row.phone, phone));
		const conversationId = loadedChat?.conversationId ?? item?.conversationId;
		chatEpoch += 1;
		if (!apiReady || !conversationId) {
			openLines = [];
			update(withMessages(data, withThread(data.messages, phone, []), 'doctor', phone, Date.now()));
			return;
		}
		try {
			await clearConversation(conversationId);
			openLines = [];
			hiddenDocs = chatDocuments.map((doc) => doc.id);
			update(withMessages(data, withThread(data.messages, phone, []), 'doctor', phone, Date.now()));
		} catch {
			showToast(text['chat.clear.failed'], 'error');
		}
	}
</script>

<div data-doctor-messages class="flex min-h-88 min-w-0 flex-col">
<div class="grid min-h-0 min-w-0 flex-1 grid-rows-[minmax(0,1fr)] gap-4 min-[1280px]:grid-cols-[minmax(15rem,19rem)_minmax(0,1fr)]">
	<aside data-thread-list aria-label="Chats" class={['min-h-0 min-w-0 flex-col gap-3 rounded-3xl border border-card-border/40 bg-surface/80 p-3 shadow-[0_8px_30px_rgb(20_20_20/0.05)] xs:p-4', current ? 'hidden min-[1280px]:flex' : 'flex']}>
		<h2 class="m-0 px-1 font-display text-lg font-semibold text-ink">Chats</h2>
		<label class="relative block">
			<span class="sr-only">Search chats</span>
			<Search class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
			<input data-thread-search type="search" bind:value={query} placeholder="Search by name or number" autocomplete="off" class="w-full rounded-full border border-card-border/60 bg-surface py-2 pl-9 pr-3 font-body text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20" />
		</label>
		<ul class="slim-scroll m-0 flex min-h-0 flex-1 list-none flex-col gap-1.5 overflow-y-auto p-0 pr-1">
			{#if current && isNewChat}
				<li>
					<button type="button" data-thread data-new-chat data-patient={current.patient} aria-current="true" class="flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-2xl border-0 bg-mist/70 p-2.5 text-left">
						<span aria-hidden="true" class="grid size-10 shrink-0 place-items-center rounded-full bg-brand font-body text-sm font-medium text-surface">{initials(current.name)}</span>
						<span class="min-w-0 flex-1">
							<span class="block truncate font-body text-sm font-medium text-ink">{current.name}</span>
							<span class="block truncate font-body text-xs text-muted">No messages yet</span>
						</span>
					</button>
				</li>
			{/if}
			{#each shownThreads as thread (thread.patient)}
				{@const open = current !== null && samePhone(current.patient, thread.patient)}
				<li>
					<button
						type="button"
						data-thread
						data-patient={thread.patient}
						data-unread={thread.unread > 0}
						aria-current={open ? 'true' : undefined}
						onclick={() => openChat(thread.patient)}
						class={['flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-2xl border-0 p-2.5 text-left transition', open ? 'bg-mist/70' : 'bg-transparent hover:bg-mist/40']}
					>
						<span aria-hidden="true" class="grid size-10 shrink-0 place-items-center rounded-full bg-brand font-body text-sm font-medium text-surface">{thread.initials || initials(thread.name)}</span>
						<span class="min-w-0 flex-1">
							<span class="flex items-baseline justify-between gap-2">
								<span class={['truncate font-body text-sm text-ink', thread.unread > 0 ? 'font-semibold' : 'font-medium']}>{thread.name}</span>
								<time datetime={new Date(thread.last.at).toISOString()} class="shrink-0 font-body text-[0.7rem] text-muted">{SHORT_DATE.format(thread.last.at)}</time>
							</span>
							<span class="flex items-center justify-between gap-2">
								<span class={['truncate font-body text-xs', thread.unread > 0 ? 'font-medium text-ink' : 'text-muted']}>{thread.last.from === 'doctor' ? 'You: ' : ''}{thread.last.text}</span>
								{#if thread.unread > 0}
									<span data-thread-unread class="grid min-w-5 shrink-0 place-items-center rounded-full bg-feature px-1.5 text-xs leading-5 text-surface">{thread.unread}</span>
								{/if}
							</span>
						</span>
					</button>
				</li>
			{:else}
				{#if query.trim() && rows.length > 0}
					<li data-threads-no-match class="rounded-2xl p-4 text-center font-body text-sm text-muted">No chat matches this search.</li>
				{:else if !current}
					<li data-threads-empty class="rounded-2xl p-4 text-center font-body text-sm text-muted">No messages yet. A patient shows up here when they write to you, and stays in the list.</li>
				{/if}
			{/each}
		</ul>
	</aside>

	<!--
		On a phone or tablet an open chat fills the whole screen, like a messaging app: the person and the call buttons at the
		top with an arrow back to the chats, the messages in the middle, the message box at the bottom.
	-->
	<div
		data-chat-screen
		class={[
			'min-h-0 min-w-0 flex-col gap-3',
			current ? 'flex' : 'hidden min-[1280px]:flex',
			current && 'max-lg:fixed max-lg:inset-0 max-lg:z-55 max-lg:h-dvh max-lg:bg-mist-light max-lg:pb-[env(safe-area-inset-bottom)] max-lg:[&>[data-chat-panel]]:rounded-none max-lg:[&>[data-chat-panel]]:bg-surface max-lg:[&>[data-chat-panel]]:border-0 max-lg:[&>[data-chat-panel]]:shadow-none max-lg:[&>[data-chat-panel]]:gap-3 max-lg:[&>[data-chat-panel]]:px-3 max-lg:[&>[data-chat-panel]]:pb-3 max-lg:[&>[data-chat-panel]]:pt-[max(0.75rem,env(safe-area-inset-top))]',
		]}
	>
		{#if current}
			<button type="button" data-thread-back-wide onclick={closeChat} class="{BUTTON} self-start max-lg:hidden min-[1280px]:hidden"><ArrowLeft class="size-3.5" aria-hidden="true" />All chats</button>
			<ChatPanel {text} role="doctor" partner={current.name} heading={current.name} subtitle={current.patient} onCall={placeCall} onClear={clearChat} onBack={closeChat} tall {messages} onMessages={write} onOpenDocument={(id) => window.location.assign(`/dashboard/patient-care?doc=${encodeURIComponent(id)}`)}>
				{#snippet attach()}
					<button type="button" data-send-document data-in-chat data-id={loadedChat?.patientId ?? inbox.find((row) => samePhone(row.phone, current.patient))?.patientId ?? ''} data-phone={current.patient} data-name={current.name} title="Attach a document" class="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-card-border bg-transparent text-brand transition hover:bg-mist/60">
						<Paperclip class="size-4" aria-hidden="true" /><span class="sr-only">Attach a document</span>
					</button>
				{/snippet}
			</ChatPanel>
		{:else}
			<div data-chat-placeholder class="grid min-h-64 place-items-center rounded-3xl border border-card-border/40 bg-surface/60 p-8 text-center">
				<div class="flex flex-col items-center gap-2 font-body text-sm text-muted">
					<MessageCircle class="size-8 text-brand" aria-hidden="true" />
					<p class="m-0">Choose a chat on the left to read it and answer.</p>
				</div>
			</div>
		{/if}
	</div>
</div>
</div>

<CallOverlay {text} mode={callMode} run={callRun} {ringing} name={answeredName || current?.name || ''} prepare={backendUrl ? prepareCall : undefined} onAnswer={() => (ringing = false)} onEnd={(record) => record && selected !== null && update(withCall(data, record, 'doctor', selected))} onClose={closeCall} />
