<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { fade, fly } from 'svelte/transition';
	import { CHAMBER_KEY, deleteChamber, listChambers, moveChamber, queryKeys, removeChamberCharge } from '../../lib/api/api';
	import { setBackendUrl, type ChamberRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { describeRule, CURRENCY_SIGN, ruleOf } from '../../lib/finance/charge';
	import { feeText } from '../../lib/chambers/convert';
	import { chargeFromApi } from '../../lib/chambers/form';
	import { problemText } from '../../lib/chambers/problems';

	/**
	 * The doctor's chambers. They are kept by the backend: this list reads them there (axios + TanStack Query) and the arrows, the
	 * pencil and the bin change them there. A fixed amount and a percentage (0 to 100) are on the chamber.
	 */
	interface Props {
		backendUrl: string;
		charges: Record<string, { chargeType: string; hospitalCharge: string }>;
		/** What this person may do (the backend checks it again). */
		can?: { create: boolean; change: boolean; delete: boolean };
	}

	let { backendUrl, charges, can = { create: true, change: true, delete: true } }: Props = $props();
	setBackendUrl(untrack(() => backendUrl));

	const client = () => getQueryClient();
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-3.5 py-2 font-body text-sm font-medium text-brand transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-40';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';
	const ICON = 'inline-grid size-8 cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 text-brand transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-30';
	const CELL = 'tbl:table-cell tbl:border-b tbl:border-line/60 tbl:px-3 tbl:py-3 tbl:align-middle';

	let search = $state('');
	let deleting = $state<ChamberRecord | null>(null);

	const chambers = createQuery(() => ({ queryKey: queryKeys.chambers(), queryFn: listChambers }), client);
	const all = $derived(chambers.data?.items ?? []);
	const shown = $derived(all.filter((item) => `${item.name.en} ${item.name.bn} ${item.address.en} ${item.offlineFeeText} ${item.openDaysText}`.toLowerCase().includes(search.trim().toLowerCase())));

	const move = createMutation(() => ({ mutationFn: (input: { id: string; direction: 'up' | 'down' }) => moveChamber(input.id, input.direction) }), client);
	const remove = createMutation(
		() => ({
			mutationFn: async (record: ChamberRecord) => {
				await deleteChamber(record.id);
				// Its private charge goes with it (a failure here must not undo the delete).
				await removeChamberCharge(record.id).catch(() => undefined);
			},
		}),
		client,
	);
	const busy = $derived(move.isPending || remove.isPending);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));
	const statusOf = (error: unknown) => (isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0);
	const refresh = () => client().invalidateQueries({ queryKey: CHAMBER_KEY });

	async function go(record: ChamberRecord, direction: 'up' | 'down') {
		if (busy) return;
		try {
			await move.mutateAsync({ id: record.id, direction });
		} catch (error) {
			toast('Order not changed', 'error', problemText(statusOf(error), isApiError(error) ? error.message : ''));
		} finally {
			await refresh();
		}
	}

	async function confirmDelete() {
		const record = deleting;
		if (!record || busy) return;
		try {
			await remove.mutateAsync(record);
			toast('Chamber deleted', 'success');
		} catch (error) {
			toast('Chamber not deleted', 'error', problemText(statusOf(error), isApiError(error) ? error.message : ''));
		} finally {
			deleting = null;
			await refresh();
		}
	}

	const chargeWords = (record: ChamberRecord) => describeRule(ruleOf(chargeFromApi(record) ?? charges[record.id]), CURRENCY_SIGN);
</script>

<div class="flex flex-col gap-5" data-chamber-list>
	{#if chambers.isPending}
		<ul class="m-0 grid list-none gap-3 p-0" aria-hidden="true" data-chamber-loading>
			{#each [0, 1] as placeholder (placeholder)}<li class="h-20 animate-pulse rounded-2xl border border-card-border/40 bg-mist-light/40"></li>{/each}
		</ul>
	{:else if chambers.isError}
		<div data-chamber-error role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
			<p class="m-0 font-body text-sm font-medium text-ink">{problemText(statusOf(chambers.error), isApiError(chambers.error) ? chambers.error.message : '')}</p>
			<button type="button" data-chamber-retry onclick={() => chambers.refetch()} class={BUTTON}>Try again</button>
		</div>
	{:else if all.length === 0}
		<div data-empty-state class="flex flex-col items-center gap-3 px-4 py-10 text-center">
			<h2 class="m-0 font-display text-xl font-semibold text-ink">No chambers yet</h2>
			<p class="m-0 max-w-md text-sm text-muted">When you add one, it appears here and on your website.</p>
			{#if can.create}<a href="/dashboard/chambers/new" class="mt-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-surface no-underline hover:bg-feature">Add the first chamber</a>{/if}
		</div>
	{:else}
		<input type="search" data-chamber-search bind:value={search} placeholder="Search chambers" aria-label="Search chambers" class="w-full max-w-xs rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20" />

		<div class="relative tbl:overflow-x-auto">
			<table role="table" class="block w-full tbl:table tbl:border-collapse tbl:text-left tbl:text-sm">
				<thead role="rowgroup" class="sr-only tbl:not-sr-only tbl:table-header-group">
					<tr role="row">
						{#each ['Chamber', 'Address', 'Hospital charge', 'Fee', 'Open on'] as heading (heading)}
							<th role="columnheader" scope="col" class="border-b border-line px-3 py-3 text-xs font-medium uppercase tracking-wide text-muted">{heading}</th>
						{/each}
						<th role="columnheader" scope="col" class="border-b border-line px-3 py-3 text-right text-xs font-medium uppercase tracking-wide text-muted">Actions</th>
					</tr>
				</thead>
				<tbody role="rowgroup" data-record-list class="grid gap-4 sm:grid-cols-2 tbl:table-row-group">
					{#each shown as item (item.id)}
						{@const index = all.findIndex((entry) => entry.id === item.id)}
						<tr role="row" data-record-row data-record-id={item.id} class="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2.5 rounded-2xl border border-card-border/40 bg-mist-light/30 p-4 xs:p-5 tbl:table-row tbl:rounded-none tbl:border-0 tbl:bg-transparent tbl:p-0">
							<td role="cell" class="col-span-2 min-w-0 {CELL}">
								<span data-record-title class="wrap-break-word font-display text-lg font-semibold leading-snug text-ink tbl:font-body tbl:text-sm tbl:leading-normal">{item.name.en}</span>
								{#if item.hasBangla}<span data-bangla-badge lang="bn" title="This chamber has a Bangla version" class="ml-2 inline-block rounded-full bg-mist px-2 py-0.5 align-middle text-[0.7rem] font-medium leading-tight text-brand">বাংলা</span>{/if}
							</td>
							<td role="cell" data-label="Address" class="order-2 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-3 text-sm before:text-muted before:content-[attr(data-label)] tbl:block tbl:before:content-none {CELL}"><span class="min-w-0 wrap-break-word text-ink">{item.address.en}</span></td>
							<td role="cell" data-label="Hospital charge" data-chamber-charge class="order-2 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-3 text-sm before:text-muted before:content-[attr(data-label)] tbl:block tbl:before:content-none {CELL}"><span class="min-w-0 text-ink">{chargeWords(item)}</span></td>
							<td role="cell" data-label="Fee" class="order-2 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-3 text-sm before:text-muted before:content-[attr(data-label)] tbl:block tbl:before:content-none {CELL}"><span class="min-w-0 text-ink">{feeText(item.offlineFeeText)}</span></td>
							<td role="cell" data-label="Open on" class="order-2 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-3 text-sm before:text-muted before:content-[attr(data-label)] tbl:block tbl:before:content-none {CELL}"><span class="min-w-0 text-ink">{item.openDaysText}</span></td>
							<td role="cell" class="order-3 col-span-2 mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 tbl:mt-0 tbl:table-cell tbl:whitespace-nowrap tbl:border-t-0 tbl:border-b tbl:border-line/60 tbl:px-3 tbl:py-3 tbl:text-right tbl:align-middle">
								<span class="inline-flex items-center gap-1">
									{#if can.change}
									<button type="button" data-chamber-up aria-label={`Move ${item.name.en} up`} title="Move up" disabled={busy || search.trim() !== '' || index === 0} onclick={() => go(item, 'up')} class={ICON}>
										<svg viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5-5 5 5"></path></svg>
									</button>
									<button type="button" data-chamber-down aria-label={`Move ${item.name.en} down`} title="Move down" disabled={busy || search.trim() !== '' || index === all.length - 1} onclick={() => go(item, 'down')} class={ICON}>
										<svg viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 5 5 5-5"></path></svg>
									</button>
									<a href={`/dashboard/chambers/${encodeURIComponent(item.id)}`} data-edit aria-label={`Edit ${item.name.en}`} title="Edit" class="{ICON} no-underline">
										<svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>
									</a>
									{/if}
									{#if can.delete}
									<button type="button" data-chamber-delete aria-label={`Delete ${item.name.en}`} title="Delete" disabled={busy} onclick={() => (deleting = item)} class="{ICON} text-red-600 hover:bg-red-50">
										<svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="m6 6 1 14h10l1-14"></path><path d="M10 11v6M14 11v6"></path></svg>
									</button>
									{/if}
								</span>
							</td>
						</tr>
					{:else}
						<tr><td class="p-6 text-center text-sm text-muted" colspan="6" data-chamber-none>No chambers match your search.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p data-chamber-summary class="m-0 font-body text-sm text-muted">Showing {shown.length === 0 ? 0 : 1} - {shown.length} of {all.length}</p>
	{/if}

	{#if deleting}
		<div class="fixed inset-0 z-55 grid place-items-center p-4" transition:fade={{ duration: 120 }}>
			<button type="button" tabindex="-1" aria-label="Close" onclick={() => (deleting = null)} class="absolute inset-0 m-0 cursor-default border-0 bg-ink/45 p-0"></button>
			<div data-chamber-confirm role="alertdialog" aria-modal="true" aria-labelledby="chamber-delete-title" aria-describedby="chamber-delete-text" in:fly={{ y: 12, duration: 160 }} class="relative flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-surface p-6 shadow-2xl">
				<div class="flex flex-col gap-1.5">
					<h3 id="chamber-delete-title" class="m-0 font-display text-lg font-semibold text-ink">Delete this chamber?</h3>
					<p id="chamber-delete-text" class="m-0 wrap-break-word font-body text-sm text-muted">"{deleting.name.en}" will be removed from the website. Appointments already booked there keep its name. This cannot be undone.</p>
				</div>
				<div class="flex flex-col gap-2">
					<button type="button" data-chamber-confirm-delete onclick={confirmDelete} disabled={busy} class="{PRIMARY} w-full">{remove.isPending ? 'Deleting...' : 'Delete'}</button>
					<button type="button" data-chamber-confirm-cancel onclick={() => (deleting = null)} disabled={busy} class="{BUTTON} w-full">Keep it</button>
				</div>
			</div>
		</div>
	{/if}
</div>
