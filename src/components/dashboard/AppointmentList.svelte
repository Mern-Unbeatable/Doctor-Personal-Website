<script lang="ts">
	import { Check, CheckCheck, Pencil, Trash2, X } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { createMutation, createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import { fade, fly } from 'svelte/transition';
	import { APPOINTMENT_KEY, deleteAppointment, listAppointments, queryKeys, updateAppointment } from '../../lib/api/api';
	import { setBackendUrl, type AppointmentRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { apiStatus, clockToApiTime, formStatus, statusLabel, type AppointmentStatus } from '../../lib/appointments/convert';
	import { appointmentProblemText } from '../../lib/appointments/form';
	import { APPOINTMENT_PAGE_SIZE, appointmentListHref, appointmentPageParam, appointmentPlace, appointmentStatusFilter, quickStatusActions, type QuickStatusAction } from '../../lib/appointments/list-filter';
	import { clampPage, pageCount, pageItems, pageRange } from '../../lib/dashboard/pagination';

	/** The appointments. They are kept by the backend: this list pages, filters, updates status, and deletes there. */
	interface Props {
		backendUrl: string;
		can?: { create: boolean; change: boolean; delete: boolean };
	}

	let { backendUrl, can = { create: true, change: true, delete: true } }: Props = $props();
	setBackendUrl(untrack(() => backendUrl));

	const client = () => getQueryClient();
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-3.5 py-2 font-body text-sm font-medium text-brand transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-40';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';
	const ICON = 'inline-grid size-8 cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 text-brand transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-30';
	const QUICK = 'inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-lg border border-card-border/70 bg-surface px-2.5 font-body text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-30 tbl:size-8 tbl:border-0 tbl:bg-transparent tbl:p-0';
	const CELL = 'tbl:table-cell tbl:border-b tbl:border-line/60 tbl:px-3 tbl:py-3 tbl:align-middle';
	const LABELLED = 'order-2 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-3 text-sm before:text-muted before:content-[attr(data-label)] tbl:before:content-none';
	const TONE: Record<AppointmentStatus, string> = {
		pending: 'bg-mist text-brand',
		confirmed: 'bg-brand text-surface',
		completed: 'bg-brand-soft/25 text-brand',
		cancelled: 'bg-transparent text-muted ring-1 ring-card-border',
	};
	const QUICK_TONE: Record<AppointmentStatus, string> = {
		pending: 'text-brand hover:bg-mist/60',
		confirmed: 'text-emerald-700 hover:bg-emerald-50',
		completed: 'text-brand hover:bg-mist/60',
		cancelled: 'text-muted hover:bg-mist/60 hover:text-ink',
	};
	const FILTERS = [
		{ value: '', label: 'All statuses' },
		{ value: 'pending', label: 'Pending' },
		{ value: 'confirmed', label: 'Confirmed' },
		{ value: 'completed', label: 'Completed' },
		{ value: 'cancelled', label: 'Cancelled' },
	] as const;

	let search = $state('');
	let debouncedSearch = $state('');
	let status = $state<'' | AppointmentStatus>(appointmentStatusFilter(window.location.search));
	let page = $state(appointmentPageParam(window.location.search));
	let deleting = $state<AppointmentRecord | null>(null);
	let updatingId = $state<string | null>(null);

	function syncUrl(nextStatus: '' | AppointmentStatus, nextPage: number) {
		const href = appointmentListHref(nextStatus, nextPage);
		if (`${window.location.pathname}${window.location.search}` !== href) history.replaceState(history.state, '', href);
	}

	function chooseStatus(next: string) {
		status = appointmentStatusFilter(next ? `?status=${next}` : '');
		page = 1;
		syncUrl(status, page);
	}

	function goToPage(nextPage: number) {
		const clamped = clampPage(nextPage, pages);
		page = clamped;
		syncUrl(status, clamped);
	}

	$effect(() => {
		const trimmed = search.trim();
		if (trimmed === debouncedSearch) return;
		const timer = window.setTimeout(() => {
			debouncedSearch = trimmed;
			if (page !== 1) {
				page = 1;
				syncUrl(status, 1);
			}
		}, 250);
		return () => window.clearTimeout(timer);
	});

	const query = $derived({
		page,
		limit: APPOINTMENT_PAGE_SIZE,
		status: status ? apiStatus(status) : '',
		search: debouncedSearch,
	});

	const appointments = createQuery(
		() => ({
			queryKey: queryKeys.appointments(query),
			queryFn: () => listAppointments(query),
			placeholderData: keepPreviousData,
		}),
		client,
	);

	const shown = $derived(appointments.data?.items ?? []);
	const counts = $derived(appointments.data?.counts);
	const total = $derived(typeof appointments.data?.total === 'number' ? appointments.data.total : shown.length);
	const pages = $derived(pageCount(total, APPOINTMENT_PAGE_SIZE));
	const current = $derived(clampPage(page, pages));
	const fallbackRange = $derived(pageRange(current, APPOINTMENT_PAGE_SIZE, total));
	const showingFrom = $derived(shown.length === 0 ? 0 : (appointments.data?.showingFrom ?? fallbackRange.from));
	const showingTo = $derived(shown.length === 0 ? 0 : (appointments.data?.showingTo ?? fallbackRange.to));
	const clinicEmpty = $derived(!status && !debouncedSearch && (counts ? counts.all === 0 : total === 0) && shown.length === 0);

	$effect(() => {
		if (!appointments.isPending && !appointments.isPlaceholderData && page > pages) {
			page = pages;
			syncUrl(status, pages);
		}
	});

	const remove = createMutation(() => ({ mutationFn: (record: AppointmentRecord) => deleteAppointment(record.id) }), client);
	const changeStatus = createMutation(
		() => ({ mutationFn: ({ id, next }: { id: string; next: AppointmentStatus }) => updateAppointment(id, { status: apiStatus(next) }) }),
		client,
	);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));
	const statusOf = (error: unknown) => (isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0);
	const clock = (item: AppointmentRecord) => item.appointmentTimeText || clockToApiTime(item.appointmentTime);
	const day = (item: AppointmentRecord) => item.appointmentDateText || item.appointmentDate;
	const filterLabel = (value: '' | AppointmentStatus, label: string) => {
		if (!counts) return label;
		const count = value ? counts[value] : counts.all;
		return typeof count === 'number' ? `${label} (${count})` : label;
	};

	async function runQuickStatus(item: AppointmentRecord, action: QuickStatusAction) {
		if (updatingId || remove.isPending) return;
		updatingId = item.id;
		try {
			await changeStatus.mutateAsync({ id: item.id, next: action.next });
			toast(action.doneText, 'success');
		} catch (error) {
			toast('Status not updated', 'error', appointmentProblemText(statusOf(error)));
		} finally {
			updatingId = null;
			await client().invalidateQueries({ queryKey: APPOINTMENT_KEY });
		}
	}

	async function confirmDelete() {
		const record = deleting;
		if (!record || remove.isPending) return;
		try {
			await remove.mutateAsync(record);
			toast('Appointment deleted', 'success');
		} catch (error) {
			toast('Appointment not deleted', 'error', appointmentProblemText(statusOf(error)));
		} finally {
			deleting = null;
			await client().invalidateQueries({ queryKey: APPOINTMENT_KEY });
		}
	}
</script>

<div class="flex flex-col gap-5" data-appointment-list>
	{#if appointments.isPending}
		<ul class="m-0 grid list-none gap-3 p-0" aria-hidden="true">
			{#each [0, 1, 2] as placeholder (placeholder)}<li class="h-16 animate-pulse rounded-2xl border border-card-border/40 bg-mist-light/40"></li>{/each}
		</ul>
	{:else if appointments.isError}
		<div role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
			<p class="m-0 font-body text-sm font-medium text-ink">{appointmentProblemText(statusOf(appointments.error))}</p>
			<button type="button" onclick={() => appointments.refetch()} class={BUTTON}>Try again</button>
		</div>
	{:else if clinicEmpty}
		<div data-empty-state class="flex flex-col items-center gap-3 px-4 py-10 text-center">
			<h2 class="m-0 font-display text-xl font-semibold text-ink">No appointments yet</h2>
			<p class="m-0 max-w-md text-sm text-muted">Booking requests from the website appear here.</p>
			{#if can.create}<a href="/dashboard/appointments/new" class="mt-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-surface no-underline hover:bg-feature">Add an appointment</a>{/if}
		</div>
	{:else}
		<div class="flex flex-wrap items-center gap-3">
			<input type="search" bind:value={search} placeholder="Search appointments" aria-label="Search appointments" class="w-full max-w-xs rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20" />
			<select value={status} onchange={(event) => chooseStatus(event.currentTarget.value)} aria-label="Status" class="rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20">
				{#each FILTERS as option (option.value)}<option value={option.value}>{filterLabel(option.value, option.label)}</option>{/each}
			</select>
		</div>
		<div class={['relative tbl:overflow-x-auto transition-opacity', appointments.isPlaceholderData && 'opacity-60']}>
			<table class="block w-full tbl:table tbl:border-collapse tbl:text-left tbl:text-sm">
				<thead class="sr-only tbl:not-sr-only tbl:table-header-group">
					<tr>
						<th scope="col" class="border-b border-line px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted">Patient</th>
						<th scope="col" class="border-b border-line px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted">Service</th>
						<th scope="col" class="border-b border-line px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted">Date</th>
						<th scope="col" class="border-b border-line px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted">Serial</th>
						<th scope="col" class="border-b border-line px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted">Time</th>
						<th scope="col" class="border-b border-line px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted">Status</th>
						<th scope="col" class="border-b border-line px-3 py-3 text-right text-xs font-medium uppercase tracking-wide text-muted">Actions</th>
					</tr>
				</thead>
				<tbody data-record-list class="grid gap-4 tbl:table-row-group">
					{#each shown as item (item.id)}
						{@const tone = formStatus(item.status)}
						{@const quick = can.change ? quickStatusActions(tone) : []}
						{@const rowBusy = updatingId === item.id || remove.isPending}
						<tr data-record-row data-record-id={item.id} class="grid min-w-0 gap-y-2.5 rounded-2xl border border-card-border/40 bg-mist-light/30 p-4 tbl:table-row tbl:rounded-none tbl:border-0 tbl:bg-transparent tbl:p-0">
							<td class="col-span-2 min-w-0 {CELL}">
								<span data-record-title class="block wrap-break-word font-display text-lg font-semibold leading-snug text-ink tbl:font-body tbl:text-sm">{item.patientName}</span>
								{#if item.phone}
									<a href={`tel:${item.phone.replace(/\s+/g, '')}`} data-appointment-phone class="mt-0.5 block w-fit font-body text-xs tabular-nums text-muted no-underline transition hover:text-brand hover:underline">{item.phone}</a>
								{/if}
							</td>
							<td data-label="Service" class="{LABELLED} {CELL}">
								<span class="flex min-w-0 flex-col gap-0.5">
									<span class="wrap-break-word text-ink">{item.serviceLabel}</span>
									<span data-appointment-place class="text-xs text-muted">{appointmentPlace(item)}</span>
								</span>
							</td>
							<td data-label="Date" class="{LABELLED} {CELL}"><span class="whitespace-nowrap text-ink">{day(item)}</span></td>
							<td data-label="Serial" class="{LABELLED} {CELL}"><span class="tabular-nums text-ink">{item.serial ? `#${item.serial}` : ''}</span></td>
							<td data-label="Time" class="{LABELLED} {CELL}"><span class="whitespace-nowrap tabular-nums text-ink">{clock(item)}</span></td>
							<td data-label="Status" class="{LABELLED} {CELL}"><span class="justify-self-start"><span data-status-badge={tone} class="inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium {TONE[tone]}">{statusLabel(tone)}</span></span></td>
							<td class="order-3 col-span-2 mt-1 border-t border-line pt-3 text-right tbl:mt-0 tbl:table-cell tbl:whitespace-nowrap tbl:border-t-0 tbl:border-b tbl:border-line/60 tbl:px-3 tbl:py-3 tbl:align-middle">
								<span class="inline-flex flex-wrap items-center justify-end gap-1.5 tbl:flex-nowrap tbl:gap-0.5">
									{#each quick as action (action.next)}
										<button
											type="button"
											data-quick-status={action.next}
											aria-label={`${action.label} ${item.patientName}`}
											title={action.label}
											disabled={rowBusy}
											onclick={() => runQuickStatus(item, action)}
											class="{QUICK} {QUICK_TONE[action.next]}"
										>
											{#if action.next === 'confirmed'}
												<Check class="size-4" strokeWidth={2} aria-hidden="true" />
											{:else if action.next === 'completed'}
												<CheckCheck class="size-4" strokeWidth={2} aria-hidden="true" />
											{:else}
												<X class="size-4" strokeWidth={2} aria-hidden="true" />
											{/if}
											<span class="tbl:sr-only">{action.label}</span>
										</button>
									{/each}
									{#if can.change}
										<a href={`/dashboard/appointments/${encodeURIComponent(item.id)}`} data-edit aria-label={`Edit ${item.patientName}`} title="Edit" class="{ICON} no-underline">
											<Pencil class="size-4" strokeWidth={1.8} aria-hidden="true" />
										</a>
									{/if}
									{#if can.delete}
										<button type="button" aria-label={`Delete ${item.patientName}`} title="Delete" disabled={rowBusy} onclick={() => (deleting = item)} class="{ICON} text-red-600 hover:bg-red-50">
											<Trash2 class="size-4" strokeWidth={1.8} aria-hidden="true" />
										</button>
									{/if}
								</span>
							</td>
						</tr>
					{:else}
						<tr><td class="p-6 text-center text-sm text-muted" colspan="7">No appointments match.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
		<div class="flex flex-wrap items-center justify-between gap-3">
			<p data-appointment-summary class="m-0 font-body text-sm text-muted">Showing {showingFrom} - {showingTo} of {total}</p>
			{#if pages > 1}
				<nav aria-label="Pages" data-appointment-pager class="flex flex-wrap items-center gap-2">
					<button type="button" data-appointment-prev disabled={current <= 1} onclick={() => goToPage(current - 1)} class={BUTTON}>Prev</button>
					{#each pageItems(current, pages) as item, index (item === 'gap' ? `gap-${index}` : item)}
						{#if item === 'gap'}
							<span aria-hidden="true" class="px-1.5 font-body text-sm text-muted">&hellip;</span>
						{:else}
							<button
								type="button"
								data-appointment-page={item}
								aria-current={item === current ? 'page' : undefined}
								onclick={() => goToPage(item)}
								class={['cursor-pointer rounded-lg border px-3.5 py-2 font-body text-sm font-medium transition', item === current ? 'border-brand bg-brand text-surface' : 'border-card-border bg-transparent text-brand hover:bg-mist/60']}
							>{item}</button>
						{/if}
					{/each}
					<button type="button" data-appointment-next disabled={current >= pages} onclick={() => goToPage(current + 1)} class={BUTTON}>Next</button>
				</nav>
			{/if}
		</div>
	{/if}

	{#if deleting}
		<div class="fixed inset-0 z-55 grid place-items-center p-4" transition:fade={{ duration: 120 }}>
			<button type="button" tabindex="-1" aria-label="Close" onclick={() => (deleting = null)} class="absolute inset-0 m-0 cursor-default border-0 bg-ink/45 p-0"></button>
			<div role="alertdialog" aria-modal="true" aria-labelledby="appointment-delete-title" in:fly={{ y: 12, duration: 160 }} class="relative flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-surface p-6 shadow-2xl">
				<h3 id="appointment-delete-title" class="m-0 font-display text-lg font-semibold text-ink">Delete this appointment?</h3>
				<p class="m-0 text-sm text-muted">"{deleting.patientName}" will be removed.</p>
				<button type="button" onclick={confirmDelete} disabled={remove.isPending} class="{PRIMARY} w-full">{remove.isPending ? 'Deleting...' : 'Delete'}</button>
				<button type="button" onclick={() => (deleting = null)} disabled={remove.isPending} class="{BUTTON} w-full">Keep it</button>
			</div>
		</div>
	{/if}
</div>
