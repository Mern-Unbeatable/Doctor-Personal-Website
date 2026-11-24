<script lang="ts">
	import CallPanel from './CallPanel.svelte';
	import ChatAttach from './ChatAttach.svelte';
	import ChatPanel from './ChatPanel.svelte';
	import { Paperclip } from '@lucide/svelte';
	import DocumentsPanel from './DocumentsPanel.svelte';
	import NotificationsPanel from './NotificationsPanel.svelte';
	import PortalFrame from './PortalFrame.svelte';
	import ProfilePanel from './ProfilePanel.svelte';
	import { datesFor, formatDateLabel, formatTimeLabel, slotsFor } from '../../lib/booking/availability';
	import { fillTemplate, formatNumber } from '../../lib/auth-ui/format';
	import { clearMockSession, readMockSession } from '../../lib/auth-ui/session';
	import type { Chamber } from '../../lib/chambers/content';
	import type { Locale } from '../../lib/i18n/locale';
	import { formatDuration, type CallRecord, type ChatMessage } from '../../lib/portal/call';
	import type { PatientDocument } from '../../lib/portal/documents';
	import { loadProfile, saveProfile, type PatientProfile } from '../../lib/portal/profile';
	import { markAllRead, markRead, removeNotification, unreadCount } from '../../lib/portal/notifications';
	import { addUpload, loadPortal, localizeSample, removeDocument, savePortal, updateDocument, withMessages, type PortalData } from '../../lib/portal/store';
	import type { IconName } from '../../lib/portal/icons';
	import { threadMessages, withThread } from '../../lib/portal/threads';
	import type { PortalText } from '../../lib/portal/text';

	interface Props {
		text: PortalText;
		locale: Locale;
		chambers: readonly Chamber[];
		/** Where to book another appointment, in the page's language. */
		bookHref: string;
		signInHref: string;
		homeHref: string;
		langLinks: { en: string; bn: string };
	}

	let { text, locale, chambers, bookHref, signInHref, homeHref, langLinks }: Props = $props();

	type Section = 'overview' | 'documents' | 'notifications' | 'messages' | 'consult' | 'profile';
	const SECTIONS: readonly Section[] = ['overview', 'documents', 'notifications', 'messages', 'consult', 'profile'];
	const SECTION_ICONS: Record<Section, IconName> = { overview: 'grid', documents: 'file', notifications: 'mail', messages: 'chat', consult: 'users', profile: 'user' };
	const SAMPLE_SLOT_INDEX = 2;
	const RECENT_COUNT = 5;

	// The mock sign-in lives in this tab. Without it, back to the sign-in page.
	const session = readMockSession(sessionStorage, 'patient');
	if (!session) window.location.replace(signInHref);
	const phone = session?.phone ?? '';

	let data = $state<PortalData>(loadPortal(localStorage));
	let profile = $state<PatientProfile>(loadProfile(localStorage, phone));
	let active = $state<Section>('overview');
	let previewId = $state<string | null>(null);
	let attachOpen = $state(false);

	const update = (next: PortalData) => {
		data = next;
		savePortal(localStorage, next);
	};

	/** What is shown: the sample items in the page's language. `data` is what is saved. */
	const shown = $derived(locale === 'bn' ? localizeSample(data, text) : data);
	const documents = $derived(shown.documents);
	/** Only this patient's own chat with the doctor. */
	const mine = $derived(threadMessages(shown.messages, phone));
	const prescriptions = $derived(documents.filter((doc) => doc.type === 'prescription'));
	const unread = $derived(unreadCount(data.notifications, 'patient'));
	const dateFormat = $derived(new Intl.DateTimeFormat(text['portal.dateLocale'], { dateStyle: 'medium', timeStyle: 'short' }));

	/** A sample next appointment: the first open day of the first chamber. */
	const nextAppointment = $derived.by(() => {
		const chamber = chambers[0];
		if (!chamber) return null;
		const date = datesFor(chamber.schedule, new Date())[0];
		const time = slotsFor(chamber.schedule)[SAMPLE_SLOT_INDEX];
		return date && time ? { chamber, when: fillTemplate(text['patient.appointment.when'], { date: formatDateLabel(date, locale), time: formatTimeLabel(time, locale) }) } : null;
	});

	const activity = $derived(
		[
			...documents.filter((doc) => doc.patient === phone).map((doc) => ({ at: doc.uploadedAt, text: fillTemplate(text['activity.uploaded'], { name: doc.name }) })),
			...data.calls.map((call) => ({ at: call.startedAt, text: fillTemplate(text['activity.call'], { mode: text[`call.mode.${call.mode}`], with: call.with, duration: formatDuration(call.durationSec) }) })),
			...threadMessages(data.messages, phone).filter((message) => message.from === 'patient').map((message) => ({ at: message.at, text: text['activity.message'] })),
		]
			.sort((a, b) => b.at - a.at)
			.slice(0, RECENT_COUNT),
	);

	const items = $derived(
		SECTIONS.map((id) => ({ id, label: text[`patient.nav.${id}`], icon: SECTION_ICONS[id], badge: id === 'notifications' ? unread : undefined })),
	);

	const upload = (doc: PatientDocument) => update(addUpload(data, doc, Date.now()));
	/** The list shown has the sample messages in the page's language; what is saved keeps the stored version of each, so a message added or deleted changes only that message. */
	const setMessages = (next: readonly ChatMessage[]) => {
		const stored = new Map(data.messages.map((message) => [message.id, message]));
		update(withMessages(data, withThread(data.messages, phone, next.map((message) => stored.get(message.id) ?? message)), 'patient', phone, Date.now()));
	};
	const saveDetails = (next: PatientProfile) => {
		profile = next;
		saveProfile(localStorage, phone, next);
	};
	const remove = (id: string) => update(removeDocument(data, id));

	function viewDocument(id: string) {
		previewId = id;
		active = 'documents';
	}

	function signOut() {
		clearMockSession(sessionStorage);
		window.location.assign(signInHref);
	}

	const card = 'flex flex-col gap-1 rounded-2xl bg-feature p-5 text-surface';
	const panel = 'flex min-w-0 flex-col gap-3 rounded-2xl border border-card-border/40 bg-surface/70 p-4 xs:p-5';
</script>

{#if session}
	<PortalFrame {text} {locale} {homeHref} {langLinks} title={text['patient.title']} {phone} displayName={profile.fullName || undefined} dashboard="patient" {items} activeId={active} onSelect={(id) => (active = id as Section)} onSignOut={signOut} lockMain={active === 'messages' || active === 'consult'}>
		<p class="m-0 mb-4 font-body text-xs text-muted">{text['portal.demoNote']}</p>

		<section data-portal-section="overview" hidden={active !== 'overview'} class="flex min-w-0 flex-col gap-5">
			<div class="grid grid-cols-1 gap-4 xs:grid-cols-2 min-[1200px]:grid-cols-4">
				<div data-patient-card="next" class={card}>
					<span class="font-body text-sm text-surface/85">{text['patient.card.next']}</span>
					<span data-card-value class="font-display text-lg font-semibold leading-snug">{nextAppointment ? nextAppointment.when : text['patient.card.none']}</span>
				</div>
				<div data-patient-card="prescriptions" class={card}>
					<span class="font-body text-sm text-surface/85">{text['patient.card.prescriptions']}</span>
					<span data-card-value class="font-display text-3xl font-semibold leading-tight">{formatNumber(prescriptions.length, locale)}</span>
				</div>
				<div data-patient-card="documents" class={card}>
					<span class="font-body text-sm text-surface/85">{text['patient.card.documents']}</span>
					<span data-card-value class="font-display text-3xl font-semibold leading-tight">{formatNumber(documents.length, locale)}</span>
				</div>
				<div data-patient-card="unread" class={card}>
					<span class="font-body text-sm text-surface/85">{text['patient.card.unread']}</span>
					<span data-card-value class="font-display text-3xl font-semibold leading-tight">{formatNumber(unread, locale)}</span>
				</div>
			</div>

			<div data-appointment-card class={panel}>
				<h2 class="m-0 font-display text-lg font-semibold text-ink">{text['patient.appointment.title']}</h2>
				{#if nextAppointment}
					<p class="m-0 font-body text-base font-medium text-ink">{nextAppointment.when}</p>
					<p class="m-0 font-body text-sm text-ink">{nextAppointment.chamber.name}, {nextAppointment.chamber.address}</p>
					<p class="m-0 font-body text-xs text-muted">{text['patient.appointment.sample']}</p>
				{/if}
				<div><a href={bookHref} class="inline-block rounded-lg border border-card-border px-3.5 py-2 font-body text-sm font-medium text-brand no-underline transition hover:bg-mist/60">{text['patient.appointment.book']}</a></div>
			</div>

			<div class="grid min-w-0 gap-5 min-[1200px]:grid-cols-2">
				<div data-recent="prescriptions" class={panel}>
					<h2 class="m-0 font-display text-lg font-semibold text-ink">{text['patient.recent.prescriptions']}</h2>
					<ul class="m-0 flex list-none flex-col gap-2 p-0">
						{#each prescriptions.slice(0, RECENT_COUNT) as doc (doc.id)}
							<li class="font-body text-sm text-ink"><button type="button" onclick={() => viewDocument(doc.id)} class="cursor-pointer border-0 bg-transparent p-0 text-left font-body text-sm text-brand underline underline-offset-2 transition-colors hover:text-feature">{doc.name}</button> <span class="text-muted">&middot; {dateFormat.format(doc.uploadedAt)}</span></li>
						{:else}
							<li class="font-body text-sm text-muted">{text['patient.empty.prescriptions']}</li>
						{/each}
					</ul>
				</div>
				<div data-recent="documents" class={panel}>
					<h2 class="m-0 font-display text-lg font-semibold text-ink">{text['patient.recent.documents']}</h2>
					<ul class="m-0 flex list-none flex-col gap-2 p-0">
						{#each documents.slice(0, RECENT_COUNT) as doc (doc.id)}
							<li class="font-body text-sm text-ink"><button type="button" onclick={() => viewDocument(doc.id)} class="cursor-pointer border-0 bg-transparent p-0 text-left font-body text-sm text-brand underline underline-offset-2 transition-colors hover:text-feature">{doc.name}</button> <span class="text-muted">&middot; {dateFormat.format(doc.uploadedAt)}</span></li>
						{:else}
							<li class="font-body text-sm text-muted">{text['patient.empty.documents']}</li>
						{/each}
					</ul>
				</div>
			</div>

			<div data-recent="activity" class={panel}>
				<h2 class="m-0 font-display text-lg font-semibold text-ink">{text['patient.recent.activity']}</h2>
				<ul class="m-0 flex list-none flex-col gap-2 p-0">
					{#each activity as entry (entry.at + entry.text)}
						<li class="font-body text-sm text-ink">{entry.text} <span class="text-muted">&middot; {dateFormat.format(entry.at)}</span></li>
					{:else}
						<li class="font-body text-sm text-muted">{text['patient.empty.activity']}</li>
					{/each}
				</ul>
			</div>
		</section>

		<section data-portal-section="documents" hidden={active !== 'documents'}>
			<DocumentsPanel {text} {documents} patient={phone} mode="patient" {previewId} onUpload={upload} onDelete={remove} onUpdate={(id, changes) => update(updateDocument(data, id, changes))} onPreview={(id) => (previewId = id)} />
		</section>

		<section data-portal-section="notifications" hidden={active !== 'notifications'}>
			<NotificationsPanel
				{text}
				audience="patient"
				notifications={shown.notifications}
				onMarkRead={(id) => update({ ...data, notifications: markRead(data.notifications, id) })}
				onMarkAll={() => update({ ...data, notifications: markAllRead(data.notifications, 'patient') })}
				onViewDocument={viewDocument}
				onOpenChat={() => (active = 'messages')}
					onDelete={(id) => update({ ...data, notifications: removeNotification(data.notifications, id) })}
			/>
		</section>

		<section data-portal-section="messages" hidden={active !== 'messages'} class="flex h-[72dvh] min-h-0 min-w-0 flex-col lg:h-auto lg:flex-1">
			<ChatPanel {text} role="patient" partner={phone} heading={text['call.doctor']} tall messages={mine} onMessages={setMessages} onOpenDocument={viewDocument}>
				{#snippet attach()}
					<button type="button" data-chat-attach title={text['chat.attach.button']} onclick={() => (attachOpen = true)} class="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-card-border bg-transparent text-brand transition hover:bg-mist/60">
						<Paperclip class="size-4" aria-hidden="true" /><span class="sr-only">{text['chat.attach.button']}</span>
					</button>
				{/snippet}
			</ChatPanel>
			<ChatAttach {text} patient={phone} bind:open={attachOpen} onSend={upload} />
		</section>

		<section data-portal-section="consult" hidden={active !== 'consult'} class="flex min-h-0 min-w-0 flex-col lg:flex-1">
			<CallPanel
				{text}
				{locale}
				role="patient"
				partner={phone}
				calls={data.calls}
				messages={mine}
				onCalls={(next: CallRecord[]) => update({ ...data, calls: next })}
				onMessages={setMessages}
				showHistory={false}
				showChat={false}
				fill
			/>
		</section>

		<section data-portal-section="profile" hidden={active !== 'profile'}>
			<ProfilePanel {text} {locale} {phone} {profile} visible={active === 'profile'} onSave={saveDetails} />
		</section>
	</PortalFrame>
{/if}
