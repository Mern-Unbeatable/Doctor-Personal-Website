<script lang="ts">
	import { onMount } from 'svelte';
	import { Building2, CalendarDays, Check, ChevronDown, Clock, MapPin, Video } from '@lucide/svelte';
	import { datesFor, formatDateLabel, formatTimeLabel, slotsByPeriod, slotsFor } from '../../lib/booking/availability';
	import { BOOKING_CHOICE_EVENT, PENDING_CHOICE_KEY, choiceFromParams, selectionFromChoice, type BookingChoice } from '../../lib/booking/preselect';
	import {
		bookingProblems,
		chooseChamber,
		chooseDate,
		chooseTime,
		chooseType,
		emptySelection,
		feeFor,
		scheduleFor,
		type BookingProblems,
		type ConsultationType,
	} from '../../lib/booking/selection';
	import type { Chamber, WeeklySchedule } from '../../lib/chambers/content';
	import type { Locale } from '../../lib/i18n/locale';
	import type { BookingText } from '../../lib/i18n/ui';
	import { FORM_FIELD_CLASS } from '../../lib/ui/classes';

	interface Props {
		idPrefix: string;
		chambers: readonly Chamber[];
		onlineFee: string;
		onlineSchedule: WeeklySchedule;
		text: BookingText;
		locale: Locale;
		/** What the last send attempt found missing. A message goes away as soon as its choice is made. */
		attempted: BookingProblems;
	}

	let { idPrefix, chambers, onlineFee, onlineSchedule, text, locale, attempted }: Props = $props();

	const TYPES: readonly ConsultationType[] = ['offline', 'online'];
	const SELECT_CLASS = `${FORM_FIELD_CLASS} cursor-pointer appearance-none pl-11 pr-12 transition hover:border-white focus:border-white`;
	const LEADING_ICON = 'pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/80';
	const TRAILING_ICON = 'select-chevron pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/80';
	const GROUP_LABEL = 'font-body text-xs font-medium uppercase tracking-wider text-white/75';
	const CHOICE = 'cursor-pointer rounded-lg border px-1 py-2.5 font-body text-sm leading-none transition';
	const CHOSEN = 'border-white bg-white font-medium text-ink shadow-md';
	const OPEN = 'border-white/40 bg-white/5 text-white hover:border-white/80 hover:bg-white/15';

	let selection = $state(emptySelection());

	const schedule = $derived(scheduleFor(selection, chambers, onlineSchedule));
	const fee = $derived(feeFor(selection, chambers, onlineFee));
	const chamber = $derived(chambers.find((item) => item.id === selection.chamberId));
	const dates = $derived(schedule ? datesFor(schedule, new Date()) : []);
	const slots = $derived(schedule && selection.date ? slotsFor(schedule) : []);
	const periods = $derived(slotsByPeriod(slots));
	const stillMissing = $derived(bookingProblems(selection, chambers));
	const shownErrors = $derived({
		chamber: attempted.chamber && stillMissing.chamber,
		date: attempted.date && stillMissing.date,
		time: attempted.time && stillMissing.time,
	});

	const typeLabel = (type: ConsultationType) => (type === 'online' ? text.online : text.offline);

	// A place picked on a chamber card (kept on the window until this form woke up) or written in the link.
	onMount(() => {
		const pending = (window as unknown as Record<string, BookingChoice | undefined>)[PENDING_CHOICE_KEY];
		const first = pending ?? choiceFromParams(new URLSearchParams(window.location.search), chambers);
		if (first) selection = selectionFromChoice(first);
		delete (window as unknown as Record<string, unknown>)[PENDING_CHOICE_KEY];
		const onChoice = (event: Event) => (selection = selectionFromChoice((event as CustomEvent<BookingChoice>).detail));
		window.addEventListener(BOOKING_CHOICE_EVENT, onChoice);
		return () => window.removeEventListener(BOOKING_CHOICE_EVENT, onChoice);
	});
</script>

<div class="flex flex-col gap-6" data-booking-fields>
	<!-- What the form sends: the choices as plain fields, so the form reads them like any other input. -->
	<input type="hidden" name="type" value={selection.type} />
	<input type="hidden" name="chamber" value={selection.chamberId} />
	<input type="hidden" name="date" value={selection.date} />
	<input type="hidden" name="time" value={selection.time} />

	<div class="flex flex-col gap-2.5" role="radiogroup" aria-label={text.type}>
		<span class={GROUP_LABEL}>{text.type}</span>
		<div class="grid grid-cols-2 gap-1 rounded-xl bg-black/15 p-1">
			{#each TYPES as type (type)}
				<button
					type="button"
					role="radio"
					aria-checked={selection.type === type}
					data-booking-type={type}
					onclick={() => (selection = chooseType(selection, type))}
					class={[
						'flex cursor-pointer items-center justify-center gap-2 rounded-lg border-0 px-3 py-3 font-body text-sm leading-snug transition',
						selection.type === type ? 'bg-white font-medium text-ink shadow-md' : 'bg-transparent text-white hover:bg-white/10',
					]}
				>
					{#if type === 'online'}<Video class="size-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />{:else}<Building2 class="size-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />{/if}
					<span>{typeLabel(type)}</span>
				</button>
			{/each}
		</div>
	</div>

	{#if selection.type === 'offline'}
		<div class="flex flex-col gap-2.5">
			<div class="relative">
				<label class="sr-only" for="{idPrefix}-chamber">{text.chamber}</label>
				<select
					id="{idPrefix}-chamber"
					data-booking-chamber
					value={selection.chamberId}
					onchange={(event) => (selection = chooseChamber(selection, event.currentTarget.value))}
					aria-invalid={shownErrors.chamber ? 'true' : undefined}
					class={SELECT_CLASS}
				>
					<option value="" class="bg-feature text-ink">{text.chamberPlaceholder}</option>
					{#each chambers as item (item.id)}
						<option value={item.id} class="bg-feature text-ink">{item.name}</option>
					{/each}
				</select>
				<span class={LEADING_ICON} aria-hidden="true"><MapPin class="size-5" strokeWidth={1.75} /></span>
				<span class={TRAILING_ICON} aria-hidden="true"><ChevronDown class="size-5" strokeWidth={1.75} /></span>
			</div>
			{#if shownErrors.chamber}
				<p data-booking-error="chamber" class="m-0 text-sm text-white" role="alert">{text.errors.chamber}</p>
			{/if}
			<p data-booking-location hidden={!chamber} class="m-0 rounded-xl border border-white/25 bg-white/10 px-4 py-3 font-body text-sm leading-snug text-white/90">
				<span class="font-medium text-white">{text.location}:</span> {chamber?.address}
			</p>
		</div>
	{/if}

	<div class="flex flex-col gap-2.5">
		<div class="relative">
			<label class="sr-only" for="{idPrefix}-booking-date">{text.date}</label>
			<select
				id="{idPrefix}-booking-date"
				data-booking-date
				value={selection.date}
				disabled={!schedule}
				onchange={(event) => (selection = chooseDate(selection, event.currentTarget.value))}
				aria-invalid={shownErrors.date ? 'true' : undefined}
				class="{SELECT_CLASS} disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-white/80"
			>
				<option value="" class="bg-feature text-ink">{schedule ? text.datePlaceholder : text.dateWaiting}</option>
				{#each dates as date (date)}
					<option value={date} class="bg-feature text-ink">{formatDateLabel(date, locale)}</option>
				{/each}
			</select>
			<span class={LEADING_ICON} aria-hidden="true"><CalendarDays class="size-5" strokeWidth={1.75} /></span>
			<span class={TRAILING_ICON} aria-hidden="true"><ChevronDown class="size-5" strokeWidth={1.75} /></span>
		</div>
		{#if shownErrors.date}
			<p data-booking-error="date" class="m-0 text-sm text-white" role="alert">{text.errors.date}</p>
		{/if}
	</div>

	{#if slots.length > 0}
		<div class="flex flex-col gap-2.5" role="radiogroup" aria-label={text.time}>
			<span class="{GROUP_LABEL} flex items-center gap-1.5"><Clock class="size-3.5" strokeWidth={2} aria-hidden="true" />{text.time}</span>
			{#each periods as part (part.period)}
				<div data-booking-period={part.period} class="flex flex-col gap-2">
					<span class="font-body text-xs text-white/65">{text.periods[part.period]}</span>
					<div class="grid grid-cols-3 gap-2 xs:grid-cols-4">
						{#each part.times as time (time)}
							<button
								type="button"
								role="radio"
								aria-checked={selection.time === time}
								data-booking-slot
								data-time={time}
								onclick={() => (selection = chooseTime(selection, time))}
								class={[CHOICE, 'flex items-center justify-center gap-1', selection.time === time ? CHOSEN : OPEN]}
							>
								{#if selection.time === time}<Check class="size-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />{/if}
								{formatTimeLabel(time, locale)}
							</button>
						{/each}
					</div>
				</div>
			{/each}
			{#if shownErrors.time}
				<p data-booking-error="time" class="m-0 text-sm text-white" role="alert">{text.errors.time}</p>
			{/if}
		</div>
	{:else if schedule && !selection.date}
		<p class="m-0 flex items-center gap-2 font-body text-sm text-white/85"><Clock class="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />{text.timeWaiting}</p>
	{/if}

	<section data-booking-summary aria-label={text.summary.title} class="flex flex-col rounded-xl border border-white/25 bg-black/15">
		<h3 class="m-0 px-5 pt-4 font-body text-xs font-medium uppercase tracking-wider text-white/75">{text.summary.title}</h3>
		<dl class="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 px-5 py-3 font-body text-sm">
			<dt class="text-white/70">{text.type}</dt>
			<dd data-summary="type" class="m-0 text-right font-medium text-white">{typeLabel(selection.type)}</dd>
			{#if selection.type === 'offline'}
				<dt class="text-white/70">{text.summary.place}</dt>
				<dd data-summary="place" class={['m-0 text-right', chamber ? 'font-medium text-white' : 'text-white/60']}>{chamber ? chamber.name : text.summary.notChosen}</dd>
			{/if}
			<dt class="text-white/70">{text.summary.date}</dt>
			<dd data-summary="date" class={['m-0 text-right', selection.date ? 'font-medium text-white' : 'text-white/60']}>{selection.date ? formatDateLabel(selection.date, locale) : text.summary.notChosen}</dd>
			<dt class="text-white/70">{text.summary.time}</dt>
			<dd data-summary="time" class={['m-0 text-right', selection.time ? 'font-medium text-white' : 'text-white/60']}>{selection.time ? formatTimeLabel(selection.time, locale) : text.summary.notChosen}</dd>
		</dl>
		<p data-booking-fee hidden={!fee} class="m-0 flex items-center justify-between gap-3 border-t border-white/20 px-5 py-4 font-body text-sm uppercase tracking-wider text-white/85">
			<span>{text.fee}</span>
			<span class="font-display text-3xl font-semibold normal-case tracking-normal text-white">{fee}</span>
		</p>
	</section>
</div>
