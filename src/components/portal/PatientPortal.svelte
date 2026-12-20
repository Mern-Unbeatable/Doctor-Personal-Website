<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import CallOverlay from './CallOverlay.svelte';
	import ChatAttach from './ChatAttach.svelte';
	import ChatPanel from './ChatPanel.svelte';
	import { Bell, CalendarDays, CalendarPlus, ChevronRight, FileText, Files, MapPin, Paperclip, Pill } from '@lucide/svelte';
	import DocumentsPanel from './DocumentsPanel.svelte';
	import NotificationsPanel from './NotificationsPanel.svelte';
	import PortalFrame from './PortalFrame.svelte';
	import ProfilePanel from './ProfilePanel.svelte';
	import { fillTemplate, formatNumber } from '../../lib/auth-ui/format';
	import { clearMockSession, readMockSession } from '../../lib/auth-ui/session';
	import { logout as backendLogout } from '../../lib/api/api';
	import type { Chamber } from '../../lib/chambers/content';
	import type { Locale } from '../../lib/i18n/locale';
	import { callerIsSelf, type CallMode, type CallRecord, type ChatMessage } from '../../lib/portal/call';
	import type { PatientDocument } from '../../lib/portal/documents';
	import { EMPTY_PROFILE, type PatientProfile } from '../../lib/portal/profile';
	import { isApiError } from '../../lib/api/client';
	import { clearConversation, deleteNotification, deletePatientDocument, fetchProfile, getNotification, incomingMessageCall, listNotifications, listOwnDocuments, markAllNotificationsRead, markNotificationRead, readPatientDocumentDownload, readPatientDocumentFile, readPatientOverview, readPatientThread, sendChatMessage, sendOwnDocument, startMessageCall, toChatMessage, updateProfile } from '../../lib/api/api';
	import { setBackendUrl, type NotificationRecord, type OverviewDocument, type PatientOverview } from '../../lib/api/backend';
	import { openMessageSocket, type MessageSocket } from '../../lib/api/message-socket';
	import { authStore, liveToken } from '../../lib/state/auth';
	import { fromBackendProfile, toBackendChanges } from '../../lib/portal/backend-profile';
	import { clinicNotification, notificationProblemText } from '../../lib/notifications/from-api';
	import { loadPortal, savePortal, withCall, type PortalData } from '../../lib/portal/store';
	import { showToast } from '../../lib/ui/toast';
	import type { IconName } from '../../lib/portal/icons';
	import { threadMessages, withThread } from '../../lib/portal/threads';
	import { toCareDocument, withDocumentCards } from '../../lib/patients/documents';
	import type { PortalText } from '../../lib/portal/text';

	/** Everything that changes with the language. */
	interface LanguagePage {
		text: PortalText;
		chambers: readonly Chamber[];
		/** Where to book another appointment, in this language. */
		bookHref: string;
		signInHref: string;
		homeHref: string;
		/** This dashboard's own address in this language. */
		href: string;
	}

	interface Props {
		/** The language the page opened in. */
		initialLocale: Locale;
		/** Both languages, so the switch changes the language in place, without loading the page again. */
		pages: Record<Locale, LanguagePage>;
		/** The separate backend that keeps the patient's details (set on the server). Empty: they stay in this browser. */
		backendUrl?: string;
	}

	let { initialLocale, pages, backendUrl = '' }: Props = $props();
	const useBackend = backendUrl !== '';
	if (useBackend) setBackendUrl(backendUrl);
	let locale = $state<Locale>(initialLocale);
	const current = $derived(pages[locale]);
	const text = $derived(current.text);
	const chambers = $derived(current.chambers);
	const bookHref = $derived(current.bookHref);
	const signInHref = $derived(current.signInHref);
	const homeHref = $derived(current.homeHref);
	const langLinks = $derived({ en: pages.en.href, bn: pages.bn.href });

	/** The language switch: the same section stays open, and the address, the page language and the tab title follow. */
	function switchLanguage(next: Locale) {
		if (next === locale) return;
		locale = next;
		history.replaceState(history.state, '', `${pages[next].href}${location.hash}`);
		document.documentElement.lang = next;
		document.title = pages[next].text['patient.title'];
	}

	type Section = 'overview' | 'documents' | 'notifications' | 'messages' | 'profile';
	const SECTIONS: readonly Section[] = ['overview', 'documents', 'notifications', 'messages', 'profile'];
	const SECTION_ICONS: Record<Section, IconName> = { overview: 'grid', documents: 'file', notifications: 'mail', messages: 'chat', profile: 'user' };
	const RECENT_COUNT = 5;

	// The mock sign-in lives in this tab. Without it, back to the sign-in page.
	const session = readMockSession(sessionStorage, 'patient');
	if (!session) window.location.replace(pages[initialLocale].signInHref);
	const phone = session?.phone ?? '';

	let data = $state<PortalData>(loadPortal(localStorage));
	let profile = $state<PatientProfile>({ ...EMPTY_PROFILE });
	/** The section is kept in the address (#messages), so a refresh or a shared link opens the same section, not the overview. */
	const sectionInAddress = (): Section => {
		const name = window.location.hash.slice(1);
		return SECTIONS.find((section) => section === name) ?? 'overview';
	};
	let active = $state<Section>(sectionInAddress());
	$effect(() => {
		const hash = active === 'overview' ? '' : `#${active}`;
		if (window.location.hash !== hash) history.replaceState(history.state, '', `${window.location.pathname}${window.location.search}${hash}`);
	});
	let previewId = $state<string | null>(null);
	let attachOpen = $state(false);
	/** The call that is going on, if any: started with the phone or video icon at the top of the chat. */
	let callMode = $state<CallMode | null>(null);
	/** Each press starts a call, including a second video call after the first one ended. */
	let callRun = $state(0);
	/** True when the other person is ringing, so the screen waits for Receive. */
	let ringing = $state(false);
	/** Set when the doctor is ringing, so the answer joins that conversation. */
	let answeredId = $state<string | null>(null);
	/** The caller's name from the incoming call. Empty when this patient placed the call. */
	let answeredName = $state('');
	/** The ring that was just declined. A new call has a different room. */
	let quietRoom = '';
	let shownRoom = '';
	/** Document cards already in the chat when it was cleared. They stay under Documents. */
	let hiddenDocs = $state<string[]>([]);
	/** Bumped when the chat is cleared, so a read that started earlier cannot put the lines back. */
	let threadEpoch = 0;

	function placeCall(mode: CallMode) {
		answeredId = null;
		answeredName = '';
		ringing = false;
		callRun += 1;
		callMode = mode;
	}

	function ownNames(): string[] {
		return [authStore.getState().user?.name ?? '', profile.fullName, ownSenderName];
	}

	async function prepareCall(mode: CallMode) {
		// Answering sends the ringing conversation. Starting sends only the kind; the backend already knows this patient.
		const ticket = answeredId ? await startMessageCall({ conversationId: answeredId, kind: mode }) : await startMessageCall({ kind: mode });
		const kind = ticket.kind === 'video' ? ('video' as const) : ('audio' as const);
		if (!answeredId) messageSocket?.signal(kind, ticket.conversationId || conversationId || '');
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
		const id = conversationId ?? answeredId;
		if (id) messageSocket?.signal(null, id);
		if (shownRoom) quietRoom = shownRoom;
		ringing = false;
		callMode = null;
	}

	// While Messages is open, look for a call every 3 seconds. A live call stays; a ring ends when the other person has hung up.
	$effect(() => {
		if (!useBackend || !liveToken() || (callMode && !ringing)) return;
		void live;
		let stop = false;
		const look = async () => {
			if (stop || (callMode && !ringing)) return;
			try {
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

	// The written chat. A reply from the doctor shows up on its own.
	$effect(() => {
		if (!useBackend || !liveToken()) return;
		void live;
		let stop = false;
		const load = async () => {
			const epoch = threadEpoch;
			try {
				const thread = await readPatientThread();
				if (stop || epoch !== threadEpoch) return;
				conversationId = thread.conversationId;
				doctorName = thread.doctorName;
				availableForCall = thread.availableForCall;
				ownSenderName = thread.messages.find((line) => line.mine)?.senderName ?? ownSenderName;
				apiMessages = thread.messages.map((line) => toChatMessage(line, 'patient'));
				await loadDocuments(() => !stop).catch(() => undefined);
			} catch {
				// The local chat stays until the backend answers.
			}
		};
		void load();
		const timer = setInterval(() => void load(), 4000);
		return () => {
			stop = true;
			clearInterval(timer);
		};
	});

	// A push from the socket server reads the same chat again. The four-second read stays for when the socket is quiet.
	$effect(() => {
		if (!useBackend) return;
		let link: MessageSocket | null = null;
		let stop = false;
		const open = () => {
			if (stop || link || !liveToken()) return;
			link = openMessageSocket(backendUrl, () => {
				live += 1;
			}, (incoming) => applyIncoming(incoming));
			messageSocket = link;
			link.join(untrack(() => conversationId));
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
		messageSocket?.join(conversationId);
	});

	const update = (next: PortalData) => {
		data = next;
		savePortal(localStorage, next);
	};

	/** The patient's documents from GET /api/documents. Empty until that answers. */
	let apiDocuments = $state<PatientDocument[] | null>(null);
	let documentUrls: string[] = [];
	const documents = $derived(apiDocuments ?? []);
	/** Wait while the signed-in patient's notifications load from GET /api/notifications. */
	let notesMode = $state<'wait' | 'api'>('wait');
	let apiRecords = $state<NotificationRecord[] | null>(null);
	let apiUnread = $state<number | null>(null);
	const notifications = $derived((apiRecords ?? []).map((item) => clinicNotification(item, 'patient', locale)));
	/** The chat from GET /api/messages. Null until that answers, and when there is no backend. */
	let apiMessages = $state<ChatMessage[] | null>(null);
	let conversationId = $state<string | null>(null);
	/** Bumped when the socket server pushes, so the chat and a ringing call are read again at once. */
	let live = $state(0);
	let messageSocket: MessageSocket | null = null;
	/** The name on this patient's own lines (`senderName` where `mine` is true). An incoming call with that name is their own. */
	let ownSenderName = $state('');
	let doctorName = $state('');
	let availableForCall = $state(true);
	/** Only this patient's own chat with the doctor. Text and documents come from the backend; call cards stay in this browser until the backend records them. */
	const mine = $derived.by(() => {
		const api = apiMessages ?? [];
		const calls = threadMessages(data.messages, phone).filter((message) => message.call && !api.some((line) => line.call));
		const seen = new Set(api.map((line) => line.id));
		const docs = (apiDocuments ?? []).filter((doc) => !hiddenDocs.includes(doc.id));
		return withDocumentCards([...api, ...calls.filter((message) => !seen.has(message.id))], docs, phone);
	});
	/** GET /api/dashboard. Null until it answers, and when there is no backend. */
	let overview = $state<PatientOverview | null>(null);
	/** 'wait' while the overview loads, 'api' once it answered, 'failed' when it could not be read (the cards then show none). */
	let overviewState = $state<'wait' | 'api' | 'failed'>('wait');
	const shownUnread = $derived(overview ? overview.unreadNotificationCount : (apiUnread ?? 0));
	/** A card's number: a dash while the overview loads, 0 when it could not be read. */
	const countText = (value: number | undefined): string => (overviewState === 'wait' ? '…' : formatNumber(value ?? 0, locale));
	/** The next appointment from the overview, when the backend sent one. The date and time use the appointment fields the clinic list already has. */
	const overviewVisit = $derived.by(() => {
		const next = overview?.nextAppointment;
		if (!next) return null;
		const date = next.appointmentDateText || '';
		const time = next.appointmentTimeText || next.appointmentTime || '';
		if (!date && !time) return null;
		const chamber = chambers.find((item) => item.id === next.chamberId);
		const written = typeof next.chamberName === 'string' ? next.chamberName : locale === 'bn' ? next.chamberName?.bn || next.chamberName?.en || '' : next.chamberName?.en || '';
		return {
			when: date && time ? fillTemplate(text['patient.appointment.when'], { date, time }) : date || time,
			place: chamber ? `${chamber.name}, ${chamber.address}` : written,
		};
	});
	const visit = $derived(overviewVisit);
	const items = $derived(
		SECTIONS.map((id) => ({
			id,
			label: text[`patient.nav.${id}`],
			icon: SECTION_ICONS[id],
			badge: id === 'notifications' ? shownUnread : undefined,
		})),
	);

	/** A newer load replaces one that is still reading files. */
	let documentLoad = 0;

	/** The patient's own documents, then each file so View can open it. */
	async function loadDocuments(alive = () => true) {
		const ticket = ++documentLoad;
		const records = await listOwnDocuments();
		if (!alive() || ticket !== documentLoad) return;
		const kept = new Map((apiDocuments ?? []).filter((doc) => doc.dataUrl).map((doc) => [doc.id, doc.dataUrl]));
		const docs = records.map((item) => {
			const doc = toCareDocument(item, profile.fullName, phone);
			const url = kept.get(doc.id);
			if (url) doc.dataUrl = url;
			return doc;
		});
		apiDocuments = docs;
		const created: string[] = [];
		for (const doc of docs) {
			if (!alive() || ticket !== documentLoad) break;
			if (doc.dataUrl) continue;
			try {
				const blob = await readPatientDocumentFile(doc.id);
				if (!alive() || ticket !== documentLoad) break;
				const url = URL.createObjectURL(blob);
				created.push(url);
				apiDocuments = (apiDocuments ?? []).map((item) => (item.id === doc.id ? { ...item, dataUrl: url } : item));
			} catch {
				// Download still asks for the file on its own.
			}
		}
		if (!alive() || ticket !== documentLoad) {
			created.forEach((url) => URL.revokeObjectURL(url));
			return;
		}
		const still = new Set((apiDocuments ?? []).map((doc) => doc.dataUrl).filter((url): url is string => Boolean(url)));
		documentUrls.filter((url) => !still.has(url)).forEach((url) => URL.revokeObjectURL(url));
		documentUrls = [...still];
	}

	async function loadNotes(alive = () => true) {
		const list = await listNotifications();
		if (!alive()) return;
		apiRecords = list.items;
		apiUnread = list.unreadCount;
		notesMode = 'api';
	}

	$effect(() => {
		if (!useBackend || !liveToken()) {
			notesMode = 'api';
			return;
		}
		let alive = true;
		void loadNotes(() => alive).catch(() => {
			if (alive) notesMode = 'api';
		});
		return () => {
			alive = false;
		};
	});

	$effect(() => {
		if (!useBackend || !liveToken()) {
			overviewState = 'failed';
			return;
		}
		let alive = true;
		void readPatientOverview()
			.then((saved) => {
				if (!alive) return;
				overview = saved;
				overviewState = 'api';
			})
			.catch(() => {
				if (alive) overviewState = 'failed';
			});
		void loadDocuments(() => alive).catch(() => undefined);
		return () => {
			alive = false;
			documentUrls.forEach((url) => URL.revokeObjectURL(url));
			documentUrls = [];
		};
	});

	/** Uploaded on the Documents page: saved to POST /api/documents. Returns the saved id. */
	const upload = async (doc: PatientDocument, file?: File): Promise<string | void> => {
		if (!file) throw new Error(text['doc.upload.failed']);
		const saved = await sendOwnDocument(file, doc.name, text[`doc.type.${doc.type}`]);
		if (!saved?.id) throw new Error(text['doc.upload.failed']);
		await loadDocuments().catch(() => undefined);
		return saved.id;
	};
	/** Sent from the chat: the file goes to the documents API, and the chat shows it from the documents list. */
	const sendInChat = async (doc: PatientDocument, file?: File) => {
		if (!file) throw new Error(text['doc.upload.failed']);
		const saved = await sendOwnDocument(file, doc.name, text[`doc.type.${doc.type}`]);
		if (!saved?.id) throw new Error(text['doc.upload.failed']);
		await loadDocuments().catch(() => undefined);
	};

	const noteStatus = (caught: unknown) => (isApiError(caught) ? (caught.isNetworkError ? 0 : caught.status) : 0);

	async function markOne(id: string) {
		try {
			await markNotificationRead(id);
			await getNotification(id);
			await loadNotes();
		} catch (caught) {
			showToast(notificationProblemText(noteStatus(caught), isApiError(caught) ? caught.message : ''), 'error');
		}
	}

	async function markEvery() {
		try {
			await markAllNotificationsRead();
			await loadNotes();
		} catch (caught) {
			showToast(notificationProblemText(noteStatus(caught), isApiError(caught) ? caught.message : ''), 'error');
		}
	}

	async function removeNote(id: string) {
		try {
			await deleteNotification(id);
			await loadNotes();
		} catch (caught) {
			showToast(notificationProblemText(noteStatus(caught), isApiError(caught) ? caught.message : ''), 'error');
		}
	}

	const setMessages = (next: readonly ChatMessage[]) => {
		void applyThread(next);
	};
	/** Writes the message box to POST /api/messages with only `{ body }`. The three-dot menu clears the chat with DELETE. One message has no delete call. */
	async function applyThread(next: readonly ChatMessage[]) {
		const textOf = (list: readonly ChatMessage[]) => list.filter((message) => !message.documentId && !message.call);
		const before = textOf(apiMessages ?? []);
		const after = textOf(next);
		if (after.length < before.length && after.length > 0) return;
		const refresh = async () => {
			const thread = await readPatientThread().catch(() => null);
			if (!thread) return;
			conversationId = thread.conversationId;
			doctorName = thread.doctorName;
			availableForCall = thread.availableForCall;
			ownSenderName = thread.messages.find((line) => line.mine)?.senderName ?? ownSenderName;
			apiMessages = thread.messages.map((line) => toChatMessage(line, 'patient'));
		};
		if (after.length === 0 && before.length > 0) {
			await clearThread();
			return;
		}
		const known = new Set(before.map((message) => message.id));
		const added = after.filter((message) => !known.has(message.id) && message.text.trim());
		if (added.length === 0) return;
		apiMessages = after;
		for (const message of added) {
			const saved = await sendChatMessage(message.text.trim()).catch(() => null);
			if (!saved?.message) continue;
			if (saved.conversationId) conversationId = saved.conversationId;
			ownSenderName = saved.message.senderName || ownSenderName;
			apiMessages = (apiMessages ?? []).map((line) => (line.id === message.id ? toChatMessage(saved.message, 'patient') : line));
		}
		await refresh();
	}

	/** The three-dot menu. DELETE /api/messages/{conversationId}. Documents stay in the documents list. */
	async function clearThread() {
		threadEpoch += 1;
		const id = conversationId;
		if (!id) {
			apiMessages = [];
			update({ ...data, messages: withThread(data.messages, phone, []) });
			return;
		}
		try {
			await clearConversation(id);
			apiMessages = [];
			hiddenDocs = (apiDocuments ?? []).map((doc) => doc.id);
			update({ ...data, messages: withThread(data.messages, phone, []) });
		} catch {
			showToast(text['chat.clear.failed'], 'error');
		}
	}
	const saveDetails = async (next: PatientProfile): Promise<boolean> => {
		try {
			const saved = fromBackendProfile(await updateProfile(toBackendChanges(next)));
			profile = saved;
			return true;
		} catch {
			return false;
		}
	};
	const remove = async (id: string) => {
		await deletePatientDocument(id);
		apiDocuments = (apiDocuments ?? []).filter((doc) => doc.id !== id);
	};
	async function downloadDocument(doc: PatientDocument) {
		try {
			const blob = await readPatientDocumentDownload(doc.id);
			const url = URL.createObjectURL(blob);
			const link = document.createElement('a');
			link.href = url;
			link.download = doc.fileName || doc.name;
			document.body.appendChild(link);
			link.click();
			link.remove();
			URL.revokeObjectURL(url);
		} catch (caught) {
			showToast(isApiError(caught) && caught.message ? caught.message : text['doc.error.damaged']);
		}
	}

	/** A phone or tablet: there the chat fills the screen. */
	const SMALL_SCREEN = '(max-width: 63.98rem)';
	/** Where the arrow at the top of the full-screen chat goes back to. */
	let beforeChat: Section = 'overview';
	/** Whether opening the chat added a step to the browser history, so the phone's Back button closes the chat. */
	let chatInHistory = false;

	function select(next: Section) {
		if (next === 'messages' && active !== 'messages' && window.matchMedia(SMALL_SCREEN).matches) {
			beforeChat = active;
			if (!chatInHistory) {
				history.pushState({ ...history.state, chatOpen: true }, '');
				chatInHistory = true;
			}
		}
		active = next;
	}

	function closeChat() {
		if (chatInHistory) history.back();
		else active = beforeChat;
	}

	onMount(() => {
		// With a backend the saved details come from there, and nothing about them is kept in this browser.
		if (useBackend) {
			fetchProfile()
				.then((saved) => (profile = fromBackendProfile(saved)))
				.catch(() => undefined);
		}
		const onPop = () => {
			if (!chatInHistory) return;
			chatInHistory = false;
			if (active === 'messages') active = beforeChat;
		};
		window.addEventListener('popstate', onPop);
		return () => window.removeEventListener('popstate', onPop);
	});

	// While the chat fills a small screen, the page behind it does not scroll.
	$effect(() => {
		const fills = active === 'messages' && window.matchMedia(SMALL_SCREEN).matches;
		document.documentElement.style.overflow = fills ? 'hidden' : '';
		return () => (document.documentElement.style.overflow = '');
	});

	function viewDocument(id: string) {
		previewId = id;
		active = 'documents';
	}

	async function signOut() {
		clearMockSession(sessionStorage);
		// The backend is told too (it forgets the token); signing out here never waits on it for long.
		if (authStore.getState().token) await Promise.race([backendLogout().catch(() => undefined), new Promise((done) => setTimeout(done, 1500))]);
		window.location.assign(signInHref);
	}

	const card = 'flex min-w-0 items-center gap-4 rounded-2xl border border-card-border/40 bg-surface/80 p-4 shadow-[0_6px_24px_rgb(20_20_20/0.05)] xs:p-5';
	const TILE = 'grid size-12 shrink-0 place-items-center rounded-xl bg-feature text-surface';
	const LABEL = 'font-body text-sm text-muted';
	const panel = 'flex min-w-0 flex-col gap-3 rounded-2xl border border-card-border/40 bg-surface/70 p-4 xs:p-5';
</script>

{#snippet overviewRow(doc: OverviewDocument)}
	<li>
		<button type="button" onclick={() => viewDocument(doc.id)} class="group flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-2 py-2 text-left transition hover:bg-mist/60">
			<span class="grid size-9 shrink-0 place-items-center rounded-lg bg-mist text-brand"><FileText class="size-4" aria-hidden="true" /></span>
			<span class="flex min-w-0 flex-1 flex-col">
				<span class="truncate font-body text-sm font-medium text-ink">{doc.name}</span>
				<span class="font-body text-xs text-muted">{doc.uploadedAtText}</span>
			</span>
			<ChevronRight class="size-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden="true" />
		</button>
	</li>
{/snippet}

{#if session}
	<PortalFrame {text} {locale} {homeHref} {langLinks} onLanguage={switchLanguage} title={text['patient.title']} {phone} displayName={profile.fullName || undefined} dashboard="patient" {items} activeId={active} onSelect={(id) => select(id as Section)} onSignOut={signOut} lockMain={active === 'messages'}>
		<section data-portal-section="overview" hidden={active !== 'overview'} class="flex min-w-0 flex-col gap-5">
			<div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-4">
				<div data-patient-card="next" class={card}>
					<span class={TILE}><CalendarDays class="size-6" aria-hidden="true" /></span>
					<div class="flex min-w-0 flex-col gap-0.5">
						<span class={LABEL}>{text['patient.card.next']}</span>
						<span data-card-value class="font-display text-lg font-semibold leading-snug text-ink">{overviewState === 'wait' ? '…' : visit ? visit.when : text['patient.card.none']}</span>
					</div>
				</div>
				<div data-patient-card="prescriptions" class={card}>
					<span class={TILE}><Pill class="size-6" aria-hidden="true" /></span>
					<div class="flex min-w-0 flex-col gap-0.5">
						<span class={LABEL}>{text['patient.card.prescriptions']}</span>
						<span data-card-value class="font-display text-3xl font-semibold leading-none text-ink">{countText(overview?.prescriptionCount)}</span>
					</div>
				</div>
				<div data-patient-card="documents" class={card}>
					<span class={TILE}><Files class="size-6" aria-hidden="true" /></span>
					<div class="flex min-w-0 flex-col gap-0.5">
						<span class={LABEL}>{text['patient.card.documents']}</span>
						<span data-card-value class="font-display text-3xl font-semibold leading-none text-ink">{countText(overview?.documentCount)}</span>
					</div>
				</div>
				<div data-patient-card="unread" class={card}>
					<span class={TILE}><Bell class="size-6" aria-hidden="true" /></span>
					<div class="flex min-w-0 flex-col gap-0.5">
						<span class={LABEL}>{text['patient.card.unread']}</span>
						<span data-card-value class="font-display text-3xl font-semibold leading-none text-ink">{countText(shownUnread)}</span>
					</div>
				</div>
			</div>

			<div data-appointment-card class="{panel} gap-4">
				<div class="flex flex-wrap items-center justify-between gap-3">
					<h2 class="m-0 font-display text-lg font-semibold text-ink">{text['patient.appointment.title']}</h2>
				</div>
				{#if visit}
					<div class="flex min-w-0 items-start gap-4">
						<span class={TILE}><CalendarDays class="size-6" aria-hidden="true" /></span>
						<div class="flex min-w-0 flex-col gap-1">
							<p class="m-0 font-display text-xl font-semibold leading-snug text-ink">{visit.when}</p>
							{#if visit.place}<p class="m-0 flex items-start gap-1.5 font-body text-sm text-muted"><MapPin class="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span class="min-w-0">{visit.place}</span></p>{/if}
						</div>
					</div>
				{/if}
				<div><a href={bookHref} class="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 font-body text-sm font-medium text-surface no-underline transition hover:opacity-90"><CalendarPlus class="size-4" aria-hidden="true" />{text['patient.appointment.book']}</a></div>
			</div>

			<div class="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] gap-5">
				<div data-recent="prescriptions" class={panel}>
					<h2 class="m-0 font-display text-lg font-semibold text-ink">{text['patient.recent.prescriptions']}</h2>
					<ul class="m-0 flex list-none flex-col gap-1 p-0">
						{#if overviewState === 'wait'}
							{#each [0, 1, 2] as placeholder (placeholder)}<li class="h-9 animate-pulse rounded-xl bg-mist-light/40"></li>{/each}
						{:else}
							{#each overview?.recentPrescriptions.slice(0, RECENT_COUNT) ?? [] as doc (doc.id)}
								{@render overviewRow(doc)}
							{:else}
								<li class="font-body text-sm text-muted">{text['patient.empty.prescriptions']}</li>
							{/each}
						{/if}
					</ul>
				</div>
				<div data-recent="documents" class={panel}>
					<h2 class="m-0 font-display text-lg font-semibold text-ink">{text['patient.recent.documents']}</h2>
					<ul class="m-0 flex list-none flex-col gap-1 p-0">
						{#if overviewState === 'wait'}
							{#each [0, 1, 2] as placeholder (placeholder)}<li class="h-9 animate-pulse rounded-xl bg-mist-light/40"></li>{/each}
						{:else}
							{#each overview?.recentDocuments.slice(0, RECENT_COUNT) ?? [] as doc (doc.id)}
								{@render overviewRow(doc)}
							{:else}
								<li class="font-body text-sm text-muted">{text['patient.empty.documents']}</li>
							{/each}
						{/if}
					</ul>
				</div>
			</div>
		</section>

		<section data-portal-section="documents" hidden={active !== 'documents'}>
			<DocumentsPanel {text} {documents} patient={phone} mode="patient" {previewId} onUpload={upload} onDelete={remove} onPreview={(id) => (previewId = id)} onDownload={downloadDocument} />
		</section>

		<section data-portal-section="notifications" hidden={active !== 'notifications'}>
			{#if notesMode === 'wait'}
				<ul class="m-0 grid list-none gap-3 p-0" aria-hidden="true" data-notifications-loading>
					{#each [0, 1] as placeholder (placeholder)}<li class="h-20 animate-pulse rounded-2xl border border-card-border/40 bg-mist-light/40"></li>{/each}
				</ul>
			{:else}
				<NotificationsPanel
					{text}
					audience="patient"
					notifications={notifications}
					onMarkRead={markOne}
					onMarkAll={markEvery}
					onViewDocument={viewDocument}
					onOpenChat={() => select('messages')}
					onDelete={removeNote}
				/>
			{/if}
		</section>

		<!-- On a phone or tablet the chat fills the whole screen, like a messaging app, with an arrow back at the top. -->
		<section data-portal-section="messages" data-chat-screen hidden={active !== 'messages'} class="flex h-[72dvh] min-h-0 min-w-0 flex-col lg:h-auto lg:flex-1 max-lg:fixed max-lg:inset-0 max-lg:z-55 max-lg:h-dvh max-lg:bg-mist-light max-lg:pb-[env(safe-area-inset-bottom)] max-lg:[&>[data-chat-panel]]:rounded-none max-lg:[&>[data-chat-panel]]:bg-surface max-lg:[&>[data-chat-panel]]:border-0 max-lg:[&>[data-chat-panel]]:shadow-none max-lg:[&>[data-chat-panel]]:gap-3 max-lg:[&>[data-chat-panel]]:px-3 max-lg:[&>[data-chat-panel]]:pb-3 max-lg:[&>[data-chat-panel]]:pt-[max(0.75rem,env(safe-area-inset-top))]">
			<ChatPanel {text} role="patient" partner={phone} heading={doctorName || text['call.doctor']} subtitle={!apiMessages || availableForCall ? text['call.available'] : text['call.unavailable']} callsEnabled={!apiMessages || availableForCall} onCall={placeCall} onClear={clearThread} onBack={closeChat} backLabel={text['chat.back']} tall messages={mine} onMessages={setMessages} onOpenDocument={viewDocument}>
				{#snippet attach()}
					<button type="button" data-chat-attach title={text['chat.attach.button']} onclick={() => (attachOpen = true)} class="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-card-border bg-transparent text-brand transition hover:bg-mist/60">
						<Paperclip class="size-4" aria-hidden="true" /><span class="sr-only">{text['chat.attach.button']}</span>
					</button>
				{/snippet}
			</ChatPanel>
			<ChatAttach {text} patient={phone} bind:open={attachOpen} onSend={sendInChat} />
		</section>

		<CallOverlay {text} mode={callMode} run={callRun} {ringing} name={answeredName || doctorName || text['call.doctor']} prepare={useBackend && liveToken() ? prepareCall : undefined} onAnswer={() => (ringing = false)} onEnd={(record) => record && update(withCall(data, record, 'patient', phone))} onClose={closeCall} />

		<section data-portal-section="profile" hidden={active !== 'profile'}>
			<ProfilePanel {text} {locale} {phone} {profile} visible={active === 'profile'} onSave={saveDetails} />
		</section>
	</PortalFrame>
{/if}
