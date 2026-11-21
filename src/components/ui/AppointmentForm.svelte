<script lang="ts">
	import { Calendar, ChevronDown, Stethoscope } from '@lucide/svelte';
	import ArrowUpRight from './ArrowUpRight.svelte';
	import BookingFields from './BookingFields.svelte';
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
	import { COUNTRY_CODES, DEFAULT_COUNTRY_CODE } from '../../lib/auth-ui/phone';
	import { FORM_FIELD_CLASS } from '../../lib/ui/classes';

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
	}

	let {
		idPrefix,
		choices = CONTACT_SERVICE_OPTIONS.map((name) => ({ value: name, label: name })),
		labels = CONTACT_FORM,
		messages = undefined,
		countries = {},
		email = CONTACT_SUPPORT.email.value,
		saveUrl = '/api/appointments',
		booking = undefined,
		chamberList = undefined,
	}: Props = $props();

	const phoneLabel = $derived(booking?.phoneLabel ?? labels.phonePlaceholder);
	let dateFocused = $state(false);
	let errors = $state<AppointmentErrors>({});
	let sent = $state<'' | 'saved' | 'email'>('');
	let sending = $state(false);
	/** What the last send attempt found missing in the booking steps. */
	let attempted = $state<BookingProblems>({});
	/** Changing this starts the booking steps again, after a request has been saved. */
	let resetCount = $state(0);

	/** The booking choices as the form holds them (hidden fields), turned into what the doctor will read. */
	function readBooking(data: FormData, chambers: readonly Chamber[], onlineFee: string, phone: string) {
		const selection = {
			type: (data.get('type') === 'online' ? 'online' : 'offline') as ConsultationType,
			chamberId: String(data.get('chamber') ?? ''),
			date: String(data.get('date') ?? ''),
			time: String(data.get('time') ?? ''),
		};
		return { problems: bookingProblems(selection, chambers), details: describeBooking(selection, chambers, onlineFee, phone), date: selection.date };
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
		let readyToSend = Object.keys(errors).length === 0;
		if (booking) {
			const choices = readBooking(data, booking.chambers, booking.onlineFee, request.phone);
			attempted = choices.problems;
			readyToSend = readyToSend && Object.keys(choices.problems).length === 0;
			request.date = choices.date;
			request.message = [choices.details, request.message.trim()].filter(Boolean).join('\n\n');
		}
		if (!readyToSend) return;

		// The short form: the place the visitor chose goes in front of the message so the doctor reads it.
		const place = chamberList?.items.find((item) => item.id === String(data.get('chamberChoice') ?? ''));
		if (place && chamberList) request.message = [`${chamberList.label}: ${place.name}`, request.message.trim()].filter(Boolean).join('\n\n');

		// 1) Save the request on the website so the doctor sees it in the dashboard.
		sending = true;
		try {
			const response = await fetch(saveUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ ...request, website: String(data.get('website') ?? '') }),
			});
			if (response.ok) {
				sent = 'saved';
				form.reset();
				attempted = {};
				resetCount += 1;
				return;
			}
		} catch {
			/* offline or no server storage: fall through to email */
		} finally {
			sending = false;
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
	class="flex min-h-0 flex-1 flex-col gap-6"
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
			inputmode="tel"
			autocomplete="tel-national"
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
			<select id="{idPrefix}-chamber" name="chamberChoice" data-chamber-choice class="{FORM_FIELD_CLASS} cursor-pointer appearance-none pr-12">
				<option value="" selected class="bg-feature text-ink">{chamberList.placeholder}</option>
				{#each chamberList.items as item (item.id)}
					<option value={item.id} class="bg-feature text-ink">{item.name}</option>
				{/each}
			</select>
			<span class="select-chevron pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/80" aria-hidden="true">
				<ChevronDown class="size-5" strokeWidth={1.75} />
			</span>
		</div>
	{/if}

	{#if booking}<span class="font-body text-xs font-medium uppercase tracking-wider text-white/75">{booking.text.service}</span>{/if}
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

	{#if booking}<span aria-hidden="true" class="font-body text-xs font-medium uppercase tracking-wider text-white/75">{booking.text.message}</span>{/if}
	<label class="sr-only" for="{idPrefix}-message">{labels.messagePlaceholder}</label>
	<textarea
		id="{idPrefix}-message"
		name="message"
		rows="4"
		placeholder={labels.messagePlaceholder}
		class="{FORM_FIELD_CLASS} min-h-32 flex-1 resize-none"
	></textarea>

	<button
		type="submit"
		disabled={sending}
		class={['mt-1.5 inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 font-body text-base font-normal text-white transition hover:bg-brand/85 disabled:cursor-wait disabled:opacity-70', booking && 'py-3.5 font-medium shadow-[0_8px_20px_rgb(20_20_20/0.2)]']}
	>
		{sending ? labels.sendingLabel : labels.submitLabel}
		<ArrowUpRight class="size-4" />
	</button>

	<!-- Screen-reader live region stays in the DOM; the visible note only appears once sent. -->
	<p class="sr-only" role="status" aria-live="polite">
		{sent === 'saved' ? labels.savedNotice : sent === 'email' ? labels.sentNotice : ''}
	</p>
	{#if sent}
		<p class="m-0 text-sm text-white" data-form-result={sent} aria-hidden="true">
			{sent === 'saved' ? labels.savedNotice : labels.sentNotice}
		</p>
	{/if}
</form>
