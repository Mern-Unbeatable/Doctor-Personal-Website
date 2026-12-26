<script lang="ts">
	import { Pencil, Trash2 } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { fade, fly } from 'svelte/transition';
	import { APPOINTMENT_KEY, deleteAppointment, listAppointments, queryKeys } from '../../lib/api/api';
	import { setBackendUrl, type AppointmentRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { clockToApiTime, formStatus, statusLabel } from '../../lib/appointments/convert';
	import { appointmentProblemText } from '../../lib/appointments/form';
	import { appointmentListHref, appointmentStatusFilter } from '../../lib/appointments/list-filter';
	import type { AppointmentStatus } from '../../lib/appointments/convert';

	/** The appointments. They are kept by the backend: this list reads them there and the bin deletes there. */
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
	const CELL = 'tbl:table-cell tbl:border-b tbl:border-line/60 tbl:px-3 tbl:py-3 tbl:align-middle';
	const LABELLED = 'order-2 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-3 text-sm before:text-muted before:content-[attr(data-label)] tbl:before:content-none';
	const TONE: Record<AppointmentStatus, string> = {
		pending: 'bg-mist text-brand',
		confirmed: 'bg-brand text-surface',
		completed: 'bg-brand-soft/25 text-brand',
		cancelled: 'bg-transparent text-muted ring-1 ring-card-border',
	};
	const FILTERS = [
		{ value: '', label: 'All statuses' },
		{ value: 'pending', label: 'Pending' },
		{ value: 'confirmed', label: 'Confirmed' },
		{ value: 'completed', label: 'Completed' },
		{ value: 'cancelled', label: 'Cancelled' },
	] as const;

	let search = $state('');
	let status = $state<'' | AppointmentStatus>(appointmentStatusFilter(window.location.search));
	let deleting = $state<AppointmentRecord | null>(null);

	function chooseStatus(next: string) {
		status = appointmentStatusFilter(next ? `?status=${next}` : '');
		const href = appointmentListHref(status);
		if (`${window.location.pathname}${window.location.search}` !== href) history.replaceState(history.state, '', href);
	}

	const appointments = createQuery(() => ({ queryKey: queryKeys.appointments(), queryFn: listAppointments }), client);
	const all = $derived(appointments.data?.items ?? []);
	const shown = $derived(
		all.filter((item) => {
			const words = `${item.patientName} ${item.serviceLabel} ${item.phone} ${item.email ?? ''} ${item.notes ?? ''}`.toLowerCase();
			return words.includes(search.trim().toLowerCase()) && (!status || formStatus(item.status) === status);
		}),
	);

	const remove = createMutation(() => ({ mutationFn: (record: AppointmentRecord) => deleteAppointment(record.id) }), client);
	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));
	const statusOf = (error: unknown) => (isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0);
	const clock = (item: AppointmentRecord) => item.appointmentTimeText || clockToApiTime(item.appointmentTime);
	const day = (item: AppointmentRecord) => item.appointmentDateText || item.appointmentDate;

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
	{:else if all.length === 0}
		<div data-empty-state class="flex flex-col items-center gap-3 px-4 py-10 text-center">
			<h2 class="m-0 font-display text-xl font-semibold text-ink">No appointments yet</h2>
			<p class="m-0 max-w-md text-sm text-muted">Booking requests from the website appear here.</p>
			{#if can.create}<a href="/dashboard/appointments/new" class="mt-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-surface no-underline hover:bg-feature">Add an appointment</a>{/if}
		</div>
	{:else}
		<div class="flex flex-wrap items-center gap-3">
			<input type="search" bind:value={search} placeholder="Search appointments" aria-label="Search appointments" class="w-full max-w-xs rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20" />
			<select value={status} onchange={(event) => chooseStatus(event.currentTarget.value)} aria-label="Status" class="rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20">
				{#each FILTERS as option (option.value)}<option value={option.value}>{option.label}</option>{/each}
			</select>
		</div>
		<div class="relative tbl:overflow-x-auto">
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
						<tr data-record-row data-record-id={item.id} class="grid min-w-0 gap-y-2.5 rounded-2xl border border-card-border/40 bg-mist-light/30 p-4 tbl:table-row tbl:rounded-none tbl:border-0 tbl:bg-transparent tbl:p-0">
							<td class="col-span-2 min-w-0 {CELL}"><span data-record-title class="wrap-break-word font-display text-lg font-semibold leading-snug text-ink tbl:font-body tbl:text-sm">{item.patientName}</span></td>
							<td data-label="Service" class="{LABELLED} {CELL}"><span class="text-ink">{item.serviceLabel}</span></td>
							<td data-label="Date" class="{LABELLED} {CELL}"><span class="text-ink">{day(item)}</span></td>
							<td data-label="Serial" class="{LABELLED} {CELL}"><span class="text-ink">{item.serial ? `#${item.serial}` : ''}</span></td>
							<td data-label="Time" class="{LABELLED} {CELL}"><span class="text-ink">{clock(item)}</span></td>
							<td data-label="Status" class="{LABELLED} {CELL}"><span class="justify-self-start"><span data-status-badge={tone} class="inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium {TONE[tone]}">{statusLabel(tone)}</span></span></td>
							<td class="order-3 col-span-2 mt-1 border-t border-line pt-3 text-right tbl:mt-0 tbl:table-cell tbl:whitespace-nowrap tbl:border-t-0 tbl:border-b tbl:border-line/60 tbl:px-3 tbl:py-3 tbl:align-middle">
								<span class="inline-flex items-center justify-end">
									{#if can.change}
										<a href={`/dashboard/appointments/${encodeURIComponent(item.id)}`} data-edit aria-label={`Edit ${item.patientName}`} title="Edit" class="{ICON} no-underline">
											<Pencil class="size-4" strokeWidth={1.8} aria-hidden="true" />
										</a>
									{/if}
									{#if can.delete}
										<button type="button" aria-label={`Delete ${item.patientName}`} title="Delete" disabled={remove.isPending} onclick={() => (deleting = item)} class="{ICON} text-red-600 hover:bg-red-50">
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
		<p class="m-0 font-body text-sm text-muted">Showing {shown.length === 0 ? 0 : 1} - {shown.length} of {all.length}</p>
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
