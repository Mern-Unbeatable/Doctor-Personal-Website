<script lang="ts">
	import { MessageCircle, Pencil, Trash2, Upload } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { createMutation, createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import { fade, fly } from 'svelte/transition';
	import { PATIENT_KEY, deletePatient, listPatients, queryKeys } from '../../lib/api/api';
	import { setBackendUrl, type PatientRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { clampPage, pageCount, pageItems, pageRange } from '../../lib/dashboard/pagination';
	import { ageAndGender, formVisit, visitDay } from '../../lib/patients/convert';
	import { patientProblemText } from '../../lib/patients/form';
	import { PATIENT_PAGE_SIZE, patientListHref, patientPageParam, patientVisitFilter, type PatientVisitFilter } from '../../lib/patients/list-filter';
	import { isPortalPatient } from '../../lib/portal/patient';

	/** The patients. They are kept by the backend: this list pages, filters, and deletes there. */
	interface Props {
		backendUrl: string;
		can?: { create: boolean; change: boolean; delete: boolean };
		/** The doctor can chat with, and send a document to, the connected patient. */
		canSendDocument?: boolean;
	}

	let { backendUrl, can = { create: true, change: true, delete: true }, canSendDocument = false }: Props = $props();
	setBackendUrl(untrack(() => backendUrl));

	const client = () => getQueryClient();
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-3.5 py-2 font-body text-sm font-medium text-brand transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-40';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';
	const ICON = 'inline-grid size-8 cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 text-brand transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-30';
	const CELL = 'tbl:table-cell tbl:border-b tbl:border-line/60 tbl:px-3 tbl:py-3 tbl:align-middle';
	const LABELLED = 'order-2 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-3 text-sm before:text-muted before:content-[attr(data-label)] tbl:before:content-none';
	const FILTERS = [
		{ value: '', label: 'All consultations' },
		{ value: 'offline', label: 'Offline (chamber)' },
		{ value: 'online', label: 'Online (video)' },
	] as const;

	let search = $state('');
	let debouncedSearch = $state('');
	let visitFilter = $state<PatientVisitFilter>(patientVisitFilter(window.location.search));
	let page = $state(patientPageParam(window.location.search));
	let deleting = $state<PatientRecord | null>(null);

	function syncUrl(nextType: PatientVisitFilter, nextPage: number) {
		const href = patientListHref(nextType, nextPage);
		if (`${window.location.pathname}${window.location.search}` !== href) history.replaceState(history.state, '', href);
	}

	function chooseVisit(next: string) {
		visitFilter = patientVisitFilter(next ? `?type=${next}` : '');
		page = 1;
		syncUrl(visitFilter, page);
	}

	function goToPage(nextPage: number) {
		const clamped = clampPage(nextPage, pages);
		page = clamped;
		syncUrl(visitFilter, clamped);
	}

	$effect(() => {
		const trimmed = search.trim();
		if (trimmed === debouncedSearch) return;
		const timer = window.setTimeout(() => {
			debouncedSearch = trimmed;
			if (page !== 1) {
				page = 1;
				syncUrl(visitFilter, 1);
			}
		}, 250);
		return () => window.clearTimeout(timer);
	});

	const consultationType = $derived(visitFilter === 'online' ? ('ONLINE' as const) : visitFilter === 'offline' ? ('OFFLINE' as const) : undefined);

	const query = $derived({
		page,
		limit: PATIENT_PAGE_SIZE,
		consultationType,
		search: debouncedSearch,
	});

	const patients = createQuery(
		() => ({
			queryKey: queryKeys.patients({ page: query.page, limit: query.limit, consultationType: query.consultationType ?? '', search: query.search }),
			queryFn: () => listPatients(query),
			placeholderData: keepPreviousData,
		}),
		client,
	);

	const shown = $derived(patients.data?.items ?? []);
	const total = $derived(typeof patients.data?.total === 'number' ? patients.data.total : shown.length);
	const pages = $derived(pageCount(total, PATIENT_PAGE_SIZE));
	const current = $derived(clampPage(page, pages));
	const fallbackRange = $derived(pageRange(current, PATIENT_PAGE_SIZE, total));
	const showingFrom = $derived(shown.length === 0 ? 0 : (patients.data?.showingFrom ?? fallbackRange.from));
	const showingTo = $derived(shown.length === 0 ? 0 : (patients.data?.showingTo ?? fallbackRange.to));
	const clinicEmpty = $derived(!visitFilter && !debouncedSearch && total === 0 && shown.length === 0);

	$effect(() => {
		if (!patients.isPending && !patients.isPlaceholderData && page > pages) {
			page = pages;
			syncUrl(visitFilter, pages);
		}
	});

	const remove = createMutation(() => ({ mutationFn: (record: PatientRecord) => deletePatient(record.id) }), client);
	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));
	const statusOf = (error: unknown) => (isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0);
	/** Chat and send-document stay on the row of a patient who has an account, the same two icons as before. */
	const connected = (item: PatientRecord) => canSendDocument && (Boolean(item.userId) || isPortalPatient(item.phone ?? ''));

	async function confirmDelete() {
		const record = deleting;
		if (!record || remove.isPending) return;
		try {
			await remove.mutateAsync(record);
			toast('Patient deleted', 'success');
		} catch (error) {
			toast('Patient not deleted', 'error', patientProblemText(statusOf(error)));
		} finally {
			deleting = null;
			await client().invalidateQueries({ queryKey: PATIENT_KEY });
		}
	}
</script>

<div class="flex flex-col gap-5" data-patient-records>
	{#if patients.isPending}
		<ul class="m-0 grid list-none gap-3 p-0" aria-hidden="true">
			{#each [0, 1] as placeholder (placeholder)}<li class="h-16 animate-pulse rounded-2xl border border-card-border/40 bg-mist-light/40"></li>{/each}
		</ul>
	{:else if patients.isError}
		<div role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
			<p class="m-0 font-body text-sm font-medium text-ink">{patientProblemText(statusOf(patients.error))}</p>
			<button type="button" onclick={() => patients.refetch()} class={BUTTON}>Try again</button>
		</div>
	{:else if clinicEmpty}
		<div data-empty-state class="flex flex-col items-center gap-3 px-4 py-10 text-center">
			<h2 class="m-0 font-display text-xl font-semibold text-ink">No patients yet</h2>
			<p class="m-0 max-w-md text-sm text-muted">When you add one, it appears here.</p>
			{#if can.create}<a href="/dashboard/patients/new" class="mt-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-surface no-underline hover:bg-feature">Add the first patient</a>{/if}
		</div>
	{:else}
		<div class="flex flex-wrap items-center gap-3">
			<input type="search" bind:value={search} placeholder="Search patients" aria-label="Search patients" class="w-full max-w-xs rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20" />
			<select value={visitFilter} onchange={(event) => chooseVisit(event.currentTarget.value)} aria-label="Consultation type" class="rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20">
				{#each FILTERS as option (option.value)}<option value={option.value}>{option.label}</option>{/each}
			</select>
		</div>
		<div class={['relative tbl:overflow-x-auto transition-opacity', patients.isPlaceholderData && 'opacity-60']}>
			<table class="block w-full tbl:table tbl:border-collapse tbl:text-left tbl:text-sm">
				<thead class="sr-only tbl:not-sr-only tbl:table-header-group">
					<tr>
						<th scope="col" class="border-b border-line px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted">Patient</th>
						<th scope="col" class="border-b border-line px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted">Age / Gender</th>
						<th scope="col" class="border-b border-line px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted">Condition</th>
						<th scope="col" class="border-b border-line px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted">Phone</th>
						<th scope="col" class="border-b border-line px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted">Visits</th>
						<th scope="col" class="border-b border-line px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted">Last visit</th>
						<th scope="col" class="border-b border-line px-3 py-3 text-right text-xs font-medium uppercase tracking-wide text-muted">Actions</th>
					</tr>
				</thead>
				<tbody data-record-list class="grid gap-4 tbl:table-row-group">
					{#each shown as item (item.id)}
						{@const visit = formVisit(item.consultationType)}
						<tr data-record-row data-record-id={item.id} class="grid min-w-0 gap-y-2.5 rounded-2xl border border-card-border/40 bg-mist-light/30 p-4 tbl:table-row tbl:rounded-none tbl:border-0 tbl:bg-transparent tbl:p-0">
							<td class="col-span-2 min-w-0 {CELL}">
								<span class="flex flex-wrap items-center gap-2">
									<span data-record-title class="wrap-break-word font-display text-lg font-semibold leading-snug text-ink tbl:font-body tbl:text-sm">{item.fullName}</span>
									<span data-visit-badge={visit} class={['inline-block whitespace-nowrap rounded-full px-2 py-0.5 font-body text-[0.7rem] font-medium', visit === 'online' ? 'bg-feature text-surface' : 'bg-mist text-brand']}>{visit === 'online' ? 'Online' : 'Offline'}</span>
								</span>
							</td>
							<td data-label="Age / Gender" class="{LABELLED} {CELL}"><span class="whitespace-nowrap text-ink">{ageAndGender(item.age, item.gender)}</span></td>
							<td data-label="Condition" class="{LABELLED} {CELL}"><span class="wrap-break-word text-ink">{item.mainCondition || '-'}</span></td>
							<td data-label="Phone" class="{LABELLED} {CELL}">
								{#if item.phone}
									<a href={`tel:${item.phone.replace(/\s+/g, '')}`} data-patient-phone class="w-fit whitespace-nowrap tabular-nums text-ink no-underline transition hover:text-brand hover:underline">{item.phone}</a>
								{:else}
									<span class="text-muted">-</span>
								{/if}
							</td>
							<td data-label="Visits" class="{LABELLED} {CELL}"><span class="tabular-nums text-ink">{item.visitCount}</span></td>
							<td data-label="Last visit" class="{LABELLED} {CELL}"><span class="whitespace-nowrap text-ink">{visitDay(item.lastVisit)}</span></td>
							<td class="order-3 col-span-2 mt-1 border-t border-line pt-3 text-right tbl:mt-0 tbl:table-cell tbl:whitespace-nowrap tbl:border-t-0 tbl:border-b tbl:border-line/60 tbl:px-3 tbl:py-3 tbl:align-middle">
								<span class="inline-flex items-center justify-end gap-0.5">
									{#if connected(item)}
										<a href={`/dashboard/messages?patient=${encodeURIComponent(item.phone)}`} data-open-chat aria-label={`Chat with ${item.fullName}`} title="Chat" class="{ICON} no-underline">
											<MessageCircle class="size-4" strokeWidth={1.8} aria-hidden="true" />
										</a>
										<button type="button" data-send-document data-id={item.id} data-name={item.fullName} data-phone={item.phone} aria-label={`Send a document to ${item.fullName}`} title="Send document" class={ICON}>
											<Upload class="size-4" strokeWidth={1.8} aria-hidden="true" />
										</button>
									{/if}
									{#if can.change}
										<a href={`/dashboard/patients/${encodeURIComponent(item.id)}`} data-edit aria-label={`Edit ${item.fullName}`} title="Edit" class="{ICON} no-underline">
											<Pencil class="size-4" strokeWidth={1.8} aria-hidden="true" />
										</a>
									{/if}
									{#if can.delete}
										<button type="button" aria-label={`Delete ${item.fullName}`} title="Delete" disabled={remove.isPending} onclick={() => (deleting = item)} class="{ICON} text-red-600 hover:bg-red-50">
											<Trash2 class="size-4" strokeWidth={1.8} aria-hidden="true" />
										</button>
									{/if}
								</span>
							</td>
						</tr>
					{:else}
						<tr><td class="p-6 text-center text-sm text-muted" colspan="7">No patients match.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
		<div class="flex flex-wrap items-center justify-between gap-3">
			<p data-patient-summary class="m-0 font-body text-sm text-muted">Showing {showingFrom} - {showingTo} of {total}</p>
			{#if pages > 1}
				<nav aria-label="Pages" data-patient-pager class="flex flex-wrap items-center gap-2">
					<button type="button" data-patient-prev disabled={current <= 1} onclick={() => goToPage(current - 1)} class={BUTTON}>Prev</button>
					{#each pageItems(current, pages) as item, index (item === 'gap' ? `gap-${index}` : item)}
						{#if item === 'gap'}
							<span aria-hidden="true" class="px-1.5 font-body text-sm text-muted">&hellip;</span>
						{:else}
							<button
								type="button"
								data-patient-page={item}
								aria-current={item === current ? 'page' : undefined}
								onclick={() => goToPage(item)}
								class={['cursor-pointer rounded-lg border px-3.5 py-2 font-body text-sm font-medium transition', item === current ? 'border-brand bg-brand text-surface' : 'border-card-border bg-transparent text-brand hover:bg-mist/60']}
							>{item}</button>
						{/if}
					{/each}
					<button type="button" data-patient-next disabled={current >= pages} onclick={() => goToPage(current + 1)} class={BUTTON}>Next</button>
				</nav>
			{/if}
		</div>
	{/if}

	{#if deleting}
		<div class="fixed inset-0 z-55 grid place-items-center p-4" transition:fade={{ duration: 120 }}>
			<button type="button" tabindex="-1" aria-label="Close" onclick={() => (deleting = null)} class="absolute inset-0 m-0 cursor-default border-0 bg-ink/45 p-0"></button>
			<div role="alertdialog" aria-modal="true" aria-labelledby="patient-delete-title" in:fly={{ y: 12, duration: 160 }} class="relative flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-surface p-6 shadow-2xl">
				<h3 id="patient-delete-title" class="m-0 font-display text-lg font-semibold text-ink">Delete this patient?</h3>
				<p class="m-0 text-sm text-muted">"{deleting.fullName}" will be removed.</p>
				<button type="button" onclick={confirmDelete} disabled={remove.isPending} class="{PRIMARY} w-full">{remove.isPending ? 'Deleting...' : 'Delete'}</button>
				<button type="button" onclick={() => (deleting = null)} disabled={remove.isPending} class="{BUTTON} w-full">Keep it</button>
			</div>
		</div>
	{/if}
</div>
