<script lang="ts">
	import { Calendar, ChevronDown, Clock, Stethoscope } from '@lucide/svelte';
	import ArrowUpRight from './ArrowUpRight.svelte';
	import BookingFields from './BookingFields.svelte';
	import { formatDateLabel, formatTimeLabel } from '../../lib/booking/availability';
	import { BOOKING_TAKEN_EVENT, ONLINE_PLACE_ID } from '../../lib/booking/serial';
	import { bookingProblems, describeBooking, type BookingProblems, type ConsultationType } from '../../lib/booking/selection';
	import type { Chamber, WeeklySchedule } from '../../lib/chambers/content';
	import type { Locale } from '../../lib/i18n/locale';
	import type { BookingText } from '../../lib/i18n/ui';
	import { CONTACT_FORM, CONTACT_SERVICE_OPTIONS, CONTACT_SUPPORT } from '../../lib/contact/content';
	import type { ValidationMessages } from '../../lib/contact/appointment';
	import {
		buildAppointmentMailto,
		composePhone,
		validateAppointment,
		type AppointmentErrors,
		type AppointmentRequest,
	} from '../../lib/contact/appointment';
	import { COUNTRY_CODES, DEFAULT_COUNTRY_CODE, limitPhoneInput } from '../../lib/auth-ui/phone';
	import { FORM_FIELD_CLASS } from '../../lib/ui/classes';
	import { createMutation } from '@tanstack/svelte-query';
	import { PATHS, getSlots, saveAppointment } from '../../lib/api/api';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';

	interface Props {
		/** Prefix for element ids so several forms can coexist on one page. */
		idPrefix: string;
		/** Services offered in the dropdown: the saved name as the value, the visitor's language as the label. */
		choices?: readonly { value: string; label: string }[];
		/** The words on the form, in the visitor's language. */
		labels?: typeof CONTACT_FORM;
		/** The error messages, in the visitor's language. */
		messages?: ValidationMessages;
		/** Country names for the country code list, by two-letter code, in the visitor's language. */
		countries?: Record<string, string>;
		/** Clinic email, used only by the email fallback. */
		email?: string;
		/** Where requests are saved. */
		saveUrl?: string;
		/** Turns on the full booking steps (type, chamber, date, time, fee). Without it the form is the short contact form. */
		booking?: { chambers: readonly Chamber[]; onlineFee: string; onlineSchedule: WeeklySchedule; text: BookingText; locale: Locale; phoneLabel: string };
		/** The places the doctor sees patients, for the short contact form's "Chamber" dropdown. Left out: no dropdown. */
		chamberList?: { items: readonly { id: string; name: string }[]; label: string; placeholder: string };
		/** Lets the message grow so this card ends level with the column beside it. */
		matchColumn?: boolean;
	}

	let {
		idPrefix,
		choices = CONTACT_SERVICE_OPTIONS.map((name) => ({ value: name, label: name })),
		labels = CONTACT_FORM,
		messages = undefined,
		countries = {},
		email = CONTACT_SUPPORT.email.value,
		saveUrl = PATHS.site.appointments,
		booking = undefined,
		chamberList = undefined,
		matchColumn = false,
	}: Props = $props();

	/** The cells of the booking grid, in the order they are read. The booking choices (BookingFields) come between the service and the message. */
	const BOOKING_CELL = { name: 'order-1', email: 'order-2', phone: 'order-3', service: 'order-4', message: 'order-6 md:col-span-2' } as const;
	const cell = (key: keyof typeof BOOKING_CELL) => (booking ? `flex flex-col gap-1.5 ${BOOKING_CELL[key]}` : 'contents');

	const phoneLabel = $derived(booking?.phoneLabel ?? labels.phonePlaceholder);
	let dateFocused = $state(false);
	/** The short form's date and chamber, so the time list can be loaded from the slots API. */
	let pickedDate = $state('');
	let pickedChamber = $state('');
	let timeChoices = $state<{ time: string; label: string }[]>([]);
	let timesMessage = $state('');
	let errors = $state<AppointmentErrors>({});
	let sent = $state<'' | 'saved' | 'email'>('');
	/** What the appointment API said when it refused the form. */
	let serverError = $state('');
	/** The serial number and time given to the visitor when the booking was saved. */
	let given = $state<{ serial: number; date: string; time: string } | null>(null);
	// Saving the request on the website is one mutation: the button is off while it runs.
	const save = createMutation(() => ({ mutationFn: (request: Record<string, unknown>) => saveAppointment(request, saveUrl) }), () => getQueryClient());
	const sending = $derived(save.isPending);
	/** What the last send attempt found missing in the booking steps. */
	let attempted = $state<BookingProblems>({});
	/** Changing this starts the booking steps again, after a request has been saved. */
	let resetCount = $state(0);

	/** The booking choices as the form holds them (hidden fields), turned into what the doctor will read. */
	/** The number box takes only the digits the chosen country's numbers have (also when the country is changed). */
	/** Free times for the chamber and day the visitor picked. The value is the API clock ("10:00"). */
	async function refreshTimes(date: string, chamber: string) {
		pickedDate = date;
		pickedChamber = chamber;
		timeChoices = [];
		timesMessage = '';
		if (booking || !chamberList) return;
		if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !chamber) {
			timesMessage = labels.timeWaiting;
			return;
		}
		try {
			const body = await getSlots(chamber, date);
			timeChoices = (body.slots ?? []).filter((slot) => slot.available !== false && slot.time).map((slot) => ({ time: slot.time, label: slot.timeText || slot.time }));
			timesMessage = timeChoices.length === 0 ? labels.timeEmpty : '';
		} catch {
			timesMessage = labels.timeEmpty;
		}
	}

	/** The other box may already have a value, so each change reads both from the form. */
	function timesFor(event: Event, which: 'date' | 'chamber') {
		const field = event.currentTarget as HTMLInputElement;
		const form = field.form;
		const date = which === 'date' ? field.value : String((form?.elements.namedItem('date') as HTMLInputElement | null)?.value ?? '');
		const chamber = which === 'chamber' ? field.value : String((form?.elements.namedItem('chamberChoice') as HTMLSelectElement | null)?.value ?? '');
		refreshTimes(date, chamber);
	}

	function limitPhone(event: Event) {
		const form = (event.currentTarget as HTMLElement).closest('form');
		const country = form?.elements.namedItem('phoneCountry') as HTMLSelectElement | null;
		const phone = form?.elements.namedItem('phone') as HTMLInputElement | null;
		if (country && phone) phone.value = limitPhoneInput(country.value, phone.value);
	}

	function readBooking(data: FormData, chambers: readonly Chamber[], onlineFee: string, phone: string) {
		const selection = {
			type: (data.get('type') === 'online' ? 'online' : 'offline') as ConsultationType,
			chamberId: String(data.get('chamber') ?? ''),
			date: String(data.get('date') ?? ''),
			time: String(data.get('time') ?? ''),
		};
		return {
			problems: bookingProblems(selection, chambers),
			details: describeBooking(selection, chambers, onlineFee, phone),
			date: selection.date,
			time: selection.time,
			place: selection.type === 'online' ? ONLINE_PLACE_ID : selection.chamberId,
		};
	}

	async function onsubmit(event: SubmitEvent) {
		event.preventDefault();
		const form = event.currentTarget as HTMLFormElement;
		const data = new FormData(form);
		const request = Object.fromEntries(
			(['name', 'email', 'phone', 'date', 'service', 'message'] as const).map((key) => [
				key,
				String(data.get(key) ?? ''),
			]),
		) as AppointmentRequest;

		// The phone number is sent with the country code chosen beside it.
		const phone = composePhone(String(data.get('phoneCountry') ?? DEFAULT_COUNTRY_CODE), String(data.get('phone') ?? ''));
		request.phone = phone.phone;

		errors = validateAppointment(request, messages, !booking);
		if (phone.problem) errors.phone = messages?.phoneInvalid ?? 'Please enter a valid phone number.';
		sent = '';
		serverError = '';
		given = null;
		let readyToSend = Object.keys(errors).length === 0;
		if (booking) {
			const choices = readBooking(data, booking.chambers, booking.onlineFee, request.phone);
			attempted = choices.problems;
			readyToSend = readyToSend && Object.keys(choices.problems).length === 0;
			request.date = choices.date;
			request.chamber = choices.place;
			request.time = choices.time;
			request.message = [choices.details, request.message.trim()].filter(Boolean).join('\n\n');
		}
		// The short contact form sends the chosen chamber and one of its API times. The message stays the note.
		if (!booking) {
			const chosenChamber = String(data.get('chamberChoice') ?? '');
			if (chosenChamber) request.chamber = chosenChamber;
			request.time = String(data.get('time') ?? '');
			if (chosenChamber && !request.time) errors = { ...errors, time: labels.timeRequired };
			readyToSend = readyToSend && !errors.time;
		}
		if (!readyToSend) return;

		// 1) Save the request on the website so the doctor sees it in the dashboard.
		try {
			const saved = await save.mutateAsync({ ...request, website: String(data.get('website') ?? '') });
			given = booking && typeof saved.serial === 'number' && saved.time && saved.date ? { serial: saved.serial, date: saved.date, time: saved.time } : null;
			sent = 'saved';
			form.reset();
			attempted = {};
			pickedDate = '';
			pickedChamber = '';
			timeChoices = [];
			timesMessage = labels.timeWaiting;
			resetCount += 1;
			return;
		} catch (error) {
			// The time was given to someone else first (or the day is full or closed): say so, show the day again, and stay on the form.
			if (booking && isApiError(error) && error.status === 409) {
				window.dispatchEvent(new CustomEvent(BOOKING_TAKEN_EVENT, { detail: error.code ?? booking.text.serial.takenNow }));
				given = null;
				return;
			}
			// The appointment API refused these fields. Stay on the form and say why.
			if (isApiError(error) && (error.status === 400 || error.status === 409 || error.status === 422)) {
				serverError = error.message;
				return;
			}
			/* offline or no server storage: fall through to email */
		}

		// 2) Fallback: open the visitor's email app with the request ready to send.
		window.location.href = buildAppointmentMailto(email, request);
		sent = 'email';
	}

	const dateClass =
		'appearance-none pr-12 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0';
</script>

<!-- Without JS the browser falls back to a plain mailto submission. -->
<form
	class={['flex min-h-0 flex-1 flex-col', booking ? 'gap-5' : 'gap-6', matchColumn && 'h-full']}
	action="mailto:{email}"
	method="post"
	enctype="text/plain"
	novalidate
	{onsubmit}
>
	<!-- Honeypot: hidden from people, filled in by bots. -->
	<div class="absolute left-[-9999px]" aria-hidden="true">
		<label>Website <input type="text" name="website" tabindex="-1" autocomplete="off" /></label>
	</div>

	<div class={booking ? ['grid min-h-0 grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-2', matchColumn && 'flex-1 md:grid-rows-[auto_auto_auto_auto_auto_minmax(5rem,1fr)]'] : 'contents'}>
	<div class={cell('name')}>
	<label class="sr-only" for="{idPrefix}-name">{labels.namePlaceholder}</label>
	<input
		id="{idPrefix}-name"
		name="name"
		type="text"
		autocomplete="name"
		required
		aria-invalid={errors.name ? 'true' : undefined}
		aria-describedby={errors.name ? `${idPrefix}-name-error` : undefined}
		placeholder={labels.namePlaceholder}
		class={FORM_FIELD_CLASS}
	/>
	{#if errors.name}
		<p id="{idPrefix}-name-error" class="m-0 text-sm text-white" role="alert">{errors.name}</p>
	{/if}
	</div>

	<div class={cell('email')}>
	<label class="sr-only" for="{idPrefix}-email">{labels.emailPlaceholder}</label>
	<input
		id="{idPrefix}-email"
		name="email"
		type="email"
		autocomplete="email"
		required
		aria-invalid={errors.email ? 'true' : undefined}
		aria-describedby={errors.email ? `${idPrefix}-email-error` : undefined}
		placeholder={labels.emailPlaceholder}
		class={FORM_FIELD_CLASS}
	/>
	{#if errors.email}
		<p id="{idPrefix}-email-error" class="m-0 text-sm text-white" role="alert">{errors.email}</p>
	{/if}
	</div>

	<div class={cell('phone')}>
	<label class="sr-only" for="{idPrefix}-phone">{phoneLabel}</label>
	<!-- The country code and the number share one box, like one field. -->
	<div
		data-phone-field
		aria-invalid={errors.phone ? 'true' : undefined}
		class="flex items-stretch rounded-[0.625rem] border border-white/90 transition focus-within:border-white focus-within:bg-white/5"
	>
		<select
			name="phoneCountry"
			data-phone-country
			onchange={limitPhone}
			aria-label={labels.countryLabel}
			class="w-26 shrink-0 cursor-pointer whitespace-nowrap rounded-l-[0.625rem] border-0 border-r border-white/40 bg-transparent py-3 pl-4 font-body text-[0.9375rem] font-normal text-white outline-none focus-visible:bg-white/10"
		>
			<!-- The box shows only the code; the open list also names the country (see global.css). -->
			<button type="button"><selectedcontent></selectedcontent></button>
			{#each COUNTRY_CODES as country (country.iso)}
				<option value={country.dial} selected={country.dial === DEFAULT_COUNTRY_CODE}><span data-cc-name>{countries[country.iso] ?? country.name}</span> <span data-cc-dial>{country.dial}</span></option>
			{/each}
		</select>
		<input
			id="{idPrefix}-phone"
			name="phone"
			type="tel"
			inputmode="numeric"
			autocomplete="tel-national"
			oninput={limitPhone}
			required={!booking}
			aria-invalid={errors.phone ? 'true' : undefined}
			aria-describedby={errors.phone ? `${idPrefix}-phone-error` : undefined}
			placeholder={phoneLabel}
			class="min-w-0 flex-1 rounded-r-[0.625rem] border-0 bg-transparent px-4 py-3 font-body text-[0.9375rem] font-normal text-white outline-none placeholder:text-white/80"
		/>
	</div>
	{#if errors.phone}
		<p id="{idPrefix}-phone-error" class="m-0 text-sm text-white" role="alert">{errors.phone}</p>
	{/if}
	</div>

	{#if booking}

		{#key resetCount}
			<BookingFields {idPrefix} chambers={booking.chambers} onlineFee={booking.onlineFee} onlineSchedule={booking.onlineSchedule} text={booking.text} locale={booking.locale} {attempted} />
		{/key}
	{:else}
	<div class="relative shrink-0">
		<label class="sr-only" for="{idPrefix}-date">{labels.datePlaceholder}</label>
		<input
			id="{idPrefix}-date"
			name="date"
			type={dateFocused ? 'date' : 'text'}
			placeholder={labels.datePlaceholder}
			onfocus={() => (dateFocused = true)}
			onchange={(event) => timesFor(event, 'date')}
			onblur={(e) => {
				if (!e.currentTarget.value) dateFocused = false;
			}}
			class="{FORM_FIELD_CLASS} {dateClass}"
		/>
		<span class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/80" aria-hidden="true">
			<Calendar class="size-5" strokeWidth={1.75} />
		</span>
	</div>
	{/if}

	{#if chamberList && !booking}
		<div class="relative shrink-0">
			<label class="sr-only" for="{idPrefix}-chamber">{chamberList.label}</label>
			<select id="{idPrefix}-chamber" name="chamberChoice" data-chamber-choice onchange={(event) => timesFor(event, 'chamber')} class="{FORM_FIELD_CLASS} cursor-pointer appearance-none pr-12">
				<option value="" selected class="bg-feature text-ink">{chamberList.placeholder}</option>
				{#each chamberList.items as item (item.id)}
					<option value={item.id} class="bg-feature text-ink">{item.name}</option>
				{/each}
			</select>
			<span class="select-chevron pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/80" aria-hidden="true">
				<ChevronDown class="size-5" strokeWidth={1.75} />
			</span>
		</div>
		<div class="relative shrink-0">
			<label class="sr-only" for="{idPrefix}-time">{labels.timePlaceholder}</label>
			<select
				id="{idPrefix}-time"
				name="time"
				data-contact-time
				aria-invalid={errors.time ? 'true' : undefined}
				aria-describedby={errors.time || timesMessage ? `${idPrefix}-time-error` : undefined}
				class="{FORM_FIELD_CLASS} cursor-pointer appearance-none pr-12"
			>
				<option value="" selected class="bg-feature text-ink">{timeChoices.length ? labels.timePlaceholder : timesMessage || labels.timeWaiting}</option>
				{#each timeChoices as choice (choice.time)}
					<option value={choice.time} class="bg-feature text-ink">{choice.label}</option>
				{/each}
			</select>
			<span class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/80" aria-hidden="true">
				<Clock class="size-5" strokeWidth={1.75} />
			</span>
			{#if errors.time}
				<p id="{idPrefix}-time-error" class="m-0 mt-1.5 text-sm text-white" role="alert">{errors.time}</p>
			{/if}
		</div>
	{/if}

	<div class={cell('service')}>
	<div class="relative shrink-0">
		<label class="sr-only" for="{idPrefix}-service">{labels.servicePlaceholder}</label>
		<select
			id="{idPrefix}-service"
			name="service"
			required
			aria-invalid={errors.service ? 'true' : undefined}
			aria-describedby={errors.service ? `${idPrefix}-service-error` : undefined}
			class="{FORM_FIELD_CLASS} cursor-pointer appearance-none pr-12 {booking ? 'pl-11' : ''}"
		>
			<!-- The closed box shows the chosen name on one line, cut with "..." when it is long (see global.css). -->
			<button type="button"><selectedcontent></selectedcontent></button>
			<option value="" disabled selected class="bg-feature text-ink">
				{labels.servicePlaceholder}
			</option>
			{#each choices as option}
				<option value={option.value} class="bg-feature text-ink">{option.label}</option>
			{/each}
		</select>
		{#if booking}<span class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/80" aria-hidden="true"><Stethoscope class="size-5" strokeWidth={1.75} /></span>{/if}
		<span class="select-chevron pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/80" aria-hidden="true">
			<ChevronDown class="size-5" strokeWidth={1.75} />
		</span>
	</div>
	{#if errors.service}
		<p id="{idPrefix}-service-error" class="m-0 text-sm text-white" role="alert">{errors.service}</p>
	{/if}
	</div>

	<div class={cell('message')}>
	<label class="sr-only" for="{idPrefix}-message">{labels.messagePlaceholder}</label>
	<textarea
		id="{idPrefix}-message"
		name="message"
		rows={booking ? 2 : 4}
		placeholder={labels.messagePlaceholder}
		class="{FORM_FIELD_CLASS} {matchColumn ? 'h-full min-h-20' : booking ? 'min-h-20' : 'min-h-32 flex-1'} resize-none"
	></textarea>
	</div>

	</div>

	<button
		type="submit"
		disabled={sending}
		class={['mt-1.5 inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 font-body text-base font-normal text-white transition hover:bg-brand/85 disabled:cursor-wait disabled:opacity-70', booking && 'py-3.5 font-medium shadow-[0_8px_20px_rgb(20_20_20/0.2)]']}
	>
		{sending ? labels.sendingLabel : labels.submitLabel}
		<ArrowUpRight class="size-4" />
	</button>
	{#if serverError}
		<p class="m-0 text-sm text-white" role="alert">{serverError}</p>
	{/if}

	<!-- Screen-reader live region stays in the DOM; the visible note only appears once sent. -->
	<p class="sr-only" role="status" aria-live="polite">
		{sent === 'saved' ? labels.savedNotice : sent === 'email' ? labels.sentNotice : ''}
	</p>
	{#if sent}
		<p class="m-0 text-sm text-white" data-form-result={sent} aria-hidden="true">
			{sent === 'saved' ? labels.savedNotice : labels.sentNotice}
		</p>
		{#if sent === 'saved' && given && booking}
			<p data-booking-serial={given.serial} class="m-0 rounded-[0.625rem] bg-white/15 px-4 py-3 text-base font-medium text-white" role="status">
				{booking.text.serial.saved
					.replace('{serial}', new Intl.NumberFormat(booking.locale === 'bn' ? 'bn-BD' : 'en-US').format(given.serial))
					.replace('{date}', formatDateLabel(given.date, booking.locale))
					.replace('{time}', formatTimeLabel(given.time, booking.locale))}
			</p>
		{/if}
	{/if}
</form>
