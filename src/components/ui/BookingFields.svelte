<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { Building2, CalendarDays, Check, ChevronDown, Clock, MapPin, Video, X } from '@lucide/svelte';
	import { datesFor, formatDateLabel, formatTimeLabel, slotsByPeriod, slotsFor } from '../../lib/booking/availability';
	import { nextFreeTime } from '../../lib/booking/selection';
	import { BOOKING_TAKEN_EVENT, ONLINE_PLACE_ID } from '../../lib/booking/serial';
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
	import { getSlots, queryKeys } from '../../lib/api/api';
	import { getQueryClient } from '../../lib/api/query-client';
	import { bookingUi } from '../../lib/state/booking-ui';

	/**
	 * The booking choices of the Schedule a check-up form, laid out as cells of the form's grid (the root has no box of
	 * its own): the type, the place, a button that opens the date and time window, and one line for the address, the fee
	 * and what is still missing. The dates and times are in a window, so the form never grows when they are chosen.
	 */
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
	const CHOICE = 'cursor-pointer rounded-lg border px-1 py-2.5 font-body text-sm leading-none transition';
	const CHOSEN = 'border-white bg-white font-medium text-ink shadow-md';
	const OPEN = 'border-white/40 bg-white/5 text-white hover:border-white/80 hover:bg-white/15';
	const DIALOG_SELECT = 'w-full cursor-pointer appearance-none rounded-[0.625rem] border border-card-border/60 bg-surface py-3 pl-11 pr-12 font-body text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60';

	let selection = $state(emptySelection());
	let dialog: HTMLDialogElement | undefined = $state();

	// Which times of the chosen day are already given to a patient: asked from the server whenever the place or the day changes.
	let taken = $state<string[]>([]);
	let dayFull = $state(false);
	let checking = $state(false);
	/** Said by the server when the time chosen was given to someone else meanwhile. */
	let notice = $state('');
	let lastAsk = 0;
	/**
	 * The system picks for the patient: "advance" finds the first day that still has a free time (after a place was chosen with
	 * Book here on a chamber card, or by a link), "time" gives the next free serial of the day the patient chose. The patient can change it.
	 */
	let autoPick = $state<false | 'advance' | 'time'>(false);
	let autoPicked = $state(false);
	const placeId = $derived(selection.type === 'online' ? ONLINE_PLACE_ID : selection.chamberId);
	const numbers = $derived(new Intl.NumberFormat(locale === 'bn' ? 'bn-BD' : 'en-US'));

	/** Gives the patient the first day with a free time, then the next free serial of the day, when the system is asked to pick. */
	function applyAuto() {
		if (!autoPick || selection.time) return;
		if (dayFull) {
			const next = autoPick === 'advance' ? dates[dates.indexOf(selection.date) + 1] : undefined;
			if (next) {
				selection = chooseDate(selection, next);
				return;
			}
			autoPick = false;
			return;
		}
		const time = nextFreeTime(slots, taken);
		if (time) {
			selection = chooseTime(selection, time);
			autoPicked = true;
		}
		autoPick = false;
	}

	async function loadDay() {
		const place = untrack(() => placeId);
		const date = untrack(() => selection.date);
		const ask = ++lastAsk;
		if (!place || !date) {
			taken = [];
			dayFull = false;
			checking = false;
			return;
		}
		checking = true;
		try {
			// Always asked again (staleTime 0): a time can be given away at any moment.
			const body = await getQueryClient().fetchQuery({ queryKey: queryKeys.slots(place, date), queryFn: () => getSlots(place, date), staleTime: 0 });
			if (ask !== lastAsk) return;
			// When the answer cannot be had every time is shown: the server still refuses a time that is taken.
			taken = Array.isArray(body.taken) ? body.taken : [];
			dayFull = Boolean(body.full);
			if (selection.time && taken.includes(selection.time)) selection = chooseTime(selection, '');
		} catch {
			if (ask === lastAsk) {
				taken = [];
				dayFull = false;
			}
		} finally {
			if (ask === lastAsk) {
				checking = false;
				applyAuto();
			}
		}
	}

	// Tell the chamber cards on the page which kind of place the form is on, so they list the right ones.
	$effect(() => {
		bookingUi.getState().setMode(selection.type);
	});

	// A place was chosen and the system picks: start with the first day the place is open.
	$effect(() => {
		if (autoPick === 'advance' && schedule && !selection.date && dates.length > 0) selection = chooseDate(selection, dates[0]!);
	});

	$effect(() => {
		void placeId;
		void selection.date;
		notice = '';
		void loadDay();
	});

	const schedule = $derived(scheduleFor(selection, chambers, onlineSchedule));
	const fee = $derived(feeFor(selection, chambers, onlineFee));
	const chamber = $derived(chambers.find((item) => item.id === selection.chamberId));
	const dates = $derived(schedule ? datesFor(schedule, new Date()) : []);
	const slots = $derived(schedule && selection.date ? slotsFor(schedule) : []);
	const periods = $derived(slotsByPeriod(slots));
	const serialOf = (time: string) => slots.indexOf(time) + 1;
	const stillMissing = $derived(bookingProblems(selection, chambers));
	const shownErrors = $derived({
		chamber: attempted.chamber && stillMissing.chamber,
		date: attempted.date && stillMissing.date,
		time: attempted.time && stillMissing.time,
	});
	/** "Mon, Nov 23 at 11:00 AM": what the button shows once something is chosen. */
	const chosenText = $derived(
		selection.date
			? [formatDateLabel(selection.date, locale), selection.time ? formatTimeLabel(selection.time, locale) : '', selection.time ? `${text.serial.label} ${numbers.format(serialOf(selection.time))}` : '']
					.filter(Boolean)
					.join(' · ')
			: '',
	);
	const problemText = $derived(notice || (shownErrors.chamber ? text.errors.chamber : shownErrors.date ? text.errors.date : shownErrors.time ? text.errors.time : ''));

	const typeLabel = (type: ConsultationType) => (type === 'online' ? text.online : text.offline);
	const openPicker = () => dialog?.showModal();
	const closePicker = () => dialog?.close();

	/** A click on the dim area around the window closes it; a click inside does not. */
	function closeOnBackdrop(event: MouseEvent) {
		if (event.target === dialog) closePicker();
	}

	// A place picked on a chamber card (kept on the window until this form woke up) or written in the link.
	onMount(() => {
		const pending = (window as unknown as Record<string, BookingChoice | undefined>)[PENDING_CHOICE_KEY];
		const first = pending ?? choiceFromParams(new URLSearchParams(window.location.search), chambers);
		if (first) {
			selection = selectionFromChoice(first);
			autoPicked = false;
			autoPick = 'advance';
		}
		delete (window as unknown as Record<string, unknown>)[PENDING_CHOICE_KEY];
		const onChoice = (event: Event) => {
			selection = selectionFromChoice((event as CustomEvent<BookingChoice>).detail);
			autoPicked = false;
			autoPick = 'advance';
		};
		// The server gave the time to someone else first: say so, clear the time and show the day again.
		const onTaken = (event: Event) => {
			selection = chooseTime(selection, '');
			void loadDay().then(() => (notice = String((event as CustomEvent<string>).detail || text.serial.takenNow)));
		};
		window.addEventListener(BOOKING_CHOICE_EVENT, onChoice);
		window.addEventListener(BOOKING_TAKEN_EVENT, onTaken);
		return () => {
			window.removeEventListener(BOOKING_CHOICE_EVENT, onChoice);
			window.removeEventListener(BOOKING_TAKEN_EVENT, onTaken);
		};
	});
</script>

<div class="contents" data-booking-fields>
	<!-- What the form sends: the choices as plain fields, so the form reads them like any other input. -->
	<input type="hidden" name="type" value={selection.type} />
	<input type="hidden" name="chamber" value={selection.chamberId} />
	<input type="hidden" name="date" value={selection.date} />
	<input type="hidden" name="time" value={selection.time} />

	<div class="order-5 grid grid-cols-2 gap-1 rounded-[0.625rem] bg-black/15 p-1 md:col-span-2" role="radiogroup" aria-label={text.type}>
		{#each TYPES as type (type)}
			<button
				type="button"
				role="radio"
				aria-checked={selection.type === type}
				data-booking-type={type}
				onclick={() => {
					selection = chooseType(selection, type);
					autoPicked = false;
					autoPick = false;
				}}
				class={[
					'flex cursor-pointer items-center justify-center gap-2 rounded-lg border-0 px-3 py-2.5 font-body text-sm leading-snug transition',
					selection.type === type ? 'bg-white font-medium text-ink shadow-md' : 'bg-transparent text-white hover:bg-white/10',
				]}
			>
				{#if type === 'online'}<Video class="size-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />{:else}<Building2 class="size-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />{/if}
				<span>{typeLabel(type)}</span>
			</button>
		{/each}
	</div>

	{#if selection.type === 'offline'}
		<div class="relative order-5">
			<label class="sr-only" for="{idPrefix}-chamber">{text.chamber}</label>
			<select
				id="{idPrefix}-chamber"
				data-booking-chamber
				value={selection.chamberId}
				onchange={(event) => {
					selection = chooseChamber(selection, event.currentTarget.value);
					autoPicked = false;
					autoPick = false;
				}}
				aria-invalid={shownErrors.chamber ? 'true' : undefined}
				class={SELECT_CLASS}
			>
				<button type="button"><selectedcontent></selectedcontent></button>
					<option value="" class="bg-feature text-ink">{text.chamberPlaceholder}</option>
				{#each chambers as item (item.id)}
					<option value={item.id} class="bg-feature text-ink">{item.name}</option>
				{/each}
			</select>
			<span class={LEADING_ICON} aria-hidden="true"><MapPin class="size-5" strokeWidth={1.75} /></span>
			<span class={TRAILING_ICON} aria-hidden="true"><ChevronDown class="size-5" strokeWidth={1.75} /></span>
		</div>
	{:else}
		<p data-booking-online-note class="order-5 m-0 flex items-center gap-3 rounded-[0.625rem] border border-white/40 bg-white/5 px-4 py-3 font-body text-[0.9375rem] text-white/90">
			<Video class="size-5 shrink-0 text-white/80" strokeWidth={1.75} aria-hidden="true" />
			{text.pick.onlineNote}
		</p>
	{/if}

	<button
		type="button"
		data-booking-open
		disabled={!schedule}
		onclick={openPicker}
		title={schedule ? undefined : text.dateWaiting}
		aria-haspopup="dialog"
		aria-invalid={shownErrors.date || shownErrors.time ? 'true' : undefined}
		class="{FORM_FIELD_CLASS} order-5 flex cursor-pointer items-center gap-3 text-left transition hover:border-white disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-white/90"
	>
		<CalendarDays class="size-5 shrink-0 text-white/80" strokeWidth={1.75} aria-hidden="true" />
		<span data-booking-chosen class={['min-w-0 flex-1 truncate', chosenText ? 'text-white' : 'text-white/80']}>{chosenText || text.pick.placeholder}</span>
		<ChevronDown class="size-5 shrink-0 text-white/80" strokeWidth={1.75} aria-hidden="true" />
	</button>

	<!-- One line for everything that comes with the choices, so the form keeps the same height. -->
	<div class="order-5 flex min-h-6 flex-wrap items-center justify-between gap-x-4 gap-y-1 font-body text-sm md:col-span-2">
		{#if problemText}
			<p data-booking-error={shownErrors.chamber ? 'chamber' : shownErrors.date ? 'date' : 'time'} class="m-0 text-white" role="alert">{problemText}</p>
		{:else}
			<p data-booking-location hidden={!chamber} class="m-0 flex min-w-0 items-center gap-2 text-white/85">
				<MapPin class="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
				<span class="min-w-0 truncate"><span class="font-medium text-white">{text.location}:</span> {chamber?.address}</span>
			</p>
		{/if}
		{#if autoPicked && selection.time && !problemText}
			<p data-booking-auto role="status" class="m-0 w-full basis-full text-white/85">{text.serial.auto}</p>
		{/if}
		<p data-booking-fee hidden={!fee} class="m-0 ml-auto flex items-baseline gap-2 text-white/85">
			<span class="text-xs uppercase tracking-wider">{text.fee}</span>
			<span class="font-display text-xl font-semibold text-white">{fee}</span>
		</p>
	</div>

	<dialog
		bind:this={dialog}
		data-booking-dialog
		aria-labelledby="{idPrefix}-pick-title"
		onclick={closeOnBackdrop}
		class="m-auto w-[min(34rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-3xl border-0 bg-surface p-0 text-ink shadow-[0_24px_60px_rgb(20_20_20/0.35)] backdrop:bg-ink/55 backdrop:backdrop-blur-sm"
	>
		<div class="flex max-h-[min(40rem,calc(100dvh-2rem))] flex-col">
			<header class="flex items-start justify-between gap-4 border-b border-line px-6 pb-4 pt-5">
				<div class="min-w-0">
					<h3 id="{idPrefix}-pick-title" class="m-0 font-display text-xl font-semibold leading-tight text-ink">{text.pick.title}</h3>
					<p class="m-0 mt-1 truncate font-body text-sm text-muted">{selection.type === 'online' ? text.online : (chamber?.name ?? text.chamberPlaceholder)}</p>
				</div>
				<button type="button" data-booking-close aria-label={text.pick.close} onclick={closePicker} class="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg border border-card-border bg-transparent text-ink transition hover:bg-mist/60">
					<X class="size-4" strokeWidth={2} aria-hidden="true" />
				</button>
			</header>

			<div class="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
				<div class="relative">
					<label class="sr-only" for="{idPrefix}-booking-date">{text.date}</label>
					<select
						id="{idPrefix}-booking-date"
						data-booking-date
						value={selection.date}
						disabled={!schedule}
						onchange={(event) => {
							selection = chooseDate(selection, event.currentTarget.value);
							autoPicked = false;
							autoPick = event.currentTarget.value ? 'time' : false;
						}}
						class={DIALOG_SELECT}
					>
						<option value="">{schedule ? text.datePlaceholder : text.dateWaiting}</option>
						{#each dates as date (date)}
							<option value={date}>{formatDateLabel(date, locale)}</option>
						{/each}
					</select>
					<span class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand" aria-hidden="true"><CalendarDays class="size-5" strokeWidth={1.75} /></span>
					<span class="select-chevron pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true"><ChevronDown class="size-5" strokeWidth={1.75} /></span>
				</div>

				{#if selection.date && dayFull}
					<p data-booking-full role="status" class="m-0 rounded-xl bg-mist px-4 py-3 font-body text-sm text-brand">{text.serial.dayFull}</p>
				{:else if slots.length > 0}
					<div class="flex flex-col gap-4" role="radiogroup" aria-label={text.time} aria-busy={checking}>
						<span class="flex items-center gap-1.5 font-body text-xs font-medium uppercase tracking-wider text-muted"><Clock class="size-3.5" strokeWidth={2} aria-hidden="true" />{text.time}</span>
						{#each periods as part (part.period)}
							<div data-booking-period={part.period} class="flex flex-col gap-2">
								<span class="font-body text-xs text-muted">{text.periods[part.period]}</span>
								<div class="grid grid-cols-3 gap-2 min-[480px]:grid-cols-4">
									{#each part.times as time (time)}
										{@const isTaken = taken.includes(time)}
										<button
											type="button"
											role="radio"
											aria-checked={selection.time === time}
											aria-label={`${formatTimeLabel(time, locale)}, ${text.serial.label} ${numbers.format(serialOf(time))}${isTaken ? `, ${text.serial.booked}` : ''}`}
											disabled={isTaken}
											data-booking-slot
											data-time={time}
											data-serial={serialOf(time)}
											data-taken={isTaken ? '' : undefined}
											onclick={() => {
												notice = '';
												autoPicked = false;
												selection = chooseTime(selection, time);
											}}
											class={[
												CHOICE,
												'flex flex-col items-center justify-center gap-1',
												isTaken
													? 'cursor-not-allowed border-card-border/40 bg-mist/40 text-muted'
													: selection.time === time
														? 'border-brand bg-brand font-medium text-white shadow-md'
														: 'border-card-border bg-transparent text-ink hover:border-brand hover:bg-mist/50',
											]}
										>
											<span class={['flex items-center gap-1 whitespace-nowrap', isTaken && 'line-through']}>
												{#if selection.time === time}<Check class="size-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />{/if}
												{formatTimeLabel(time, locale)}
											</span>
											<span class="text-[0.65rem] font-normal opacity-75">{isTaken ? text.serial.booked : `${text.serial.label} ${numbers.format(serialOf(time))}`}</span>
										</button>
									{/each}
								</div>
							</div>
						{/each}
					</div>
				{:else if schedule && !selection.date}
					<p class="m-0 flex items-center gap-2 font-body text-sm text-muted"><Clock class="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />{text.timeWaiting}</p>
				{/if}
			</div>

			<footer class="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-mist-light/40 px-6 py-4">
				<p data-booking-picked class="m-0 min-w-0 flex-1 truncate font-body text-sm text-ink">
					{#if chosenText && selection.time}<span class="font-medium">{chosenText}</span>{:else}<span class="text-muted">{text.pick.placeholder}</span>{/if}
				</p>
				<button type="button" data-booking-confirm disabled={!selection.date || !selection.time} onclick={closePicker} class="cursor-pointer rounded-lg border-0 bg-brand px-6 py-2.5 font-body text-sm font-medium text-white transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-50">
					{text.pick.confirm}
				</button>
			</footer>
		</div>
	</dialog>
</div>
