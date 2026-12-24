<script lang="ts">
	import { Pencil, Trash2 } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { fade, fly } from 'svelte/transition';
	import { FEE_KEY, deleteFee, listChambers, listFees, queryKeys } from '../../lib/api/api';
	import { setBackendUrl, type FeeRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { chamberOfPlan } from '../../lib/fees/chamber-link';
	import { feeEditorHref, feeListFilter, feeListHref, feeProblemText, type FeeListFilter } from '../../lib/fees/form';

	/** The consultation fees. They are kept by the backend: this list reads them there (all of them, with the doctor token) and the bin deletes there. */
	interface Props {
		backendUrl: string;
		/** What this person may do (the backend checks it again). */
		can?: { create: boolean; change: boolean; delete: boolean };
	}

	let { backendUrl, can = { create: true, change: true, delete: true } }: Props = $props();
	setBackendUrl(untrack(() => backendUrl));

	const client = () => getQueryClient();
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-3.5 py-2 font-body text-sm font-medium text-brand transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-40';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';
	const ICON = 'inline-grid size-8 cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 text-brand transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-30';
	const CELL = 'tbl:table-cell tbl:border-b tbl:border-line/60 tbl:px-3 tbl:py-3 tbl:align-middle';

	let search = $state('');
	let filter = $state<FeeListFilter>(feeListFilter(window.location.search));

	// The New button sits outside this list. It carries the open tab, so a new plan comes back to the same one.
	$effect(() => {
		document.querySelectorAll<HTMLAnchorElement>('[data-new-record]').forEach((link) => {
			link.href = feeEditorHref(null, filter);
		});
	});

	function chooseFilter(value: FeeListFilter) {
		filter = value;
		const next = feeListHref(value);
		if (`${window.location.pathname}${window.location.search}` !== next) history.replaceState(history.state, '', next);
	}
	let deleting = $state<FeeRecord | null>(null);

	const fees = createQuery(() => ({ queryKey: queryKeys.fees(), queryFn: listFees }), client);
	const all = $derived(fees.data?.items ?? []);
	const shown = $derived(all.filter((item) => (filter === "all" || item.type === filter) && `${item.name.en} ${item.name.bn} ${item.priceText} ${item.type}`.toLowerCase().includes(search.trim().toLowerCase())));

	// Each Offline plan belongs to one chamber, whose fee is the plan's price on the website.
	const chambers = createQuery(() => ({ queryKey: queryKeys.chambers(), queryFn: listChambers, staleTime: 60_000 }), client);
	const chamberList = $derived([...(chambers.data?.items ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).map((chamber) => ({ ...chamber, nameEn: chamber.name.en })));
	const chamberOf = (record: FeeRecord) => chamberOfPlan({ chamberId: record.chamberId, nameEn: record.name.en }, chamberList);
	const offlinePlans = $derived(all.filter((item) => item.type === 'OFFLINE'));
	const chambersWithoutPlan = $derived(chambers.isSuccess ? chamberList.filter((chamber) => !offlinePlans.some((plan) => chamberOf(plan)?.id === chamber.id)) : []);

	const remove = createMutation(() => ({ mutationFn: (record: FeeRecord) => deleteFee(record.id) }), client);
	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));
	const statusOf = (error: unknown) => (isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0);
	const clip = (text: string, max = 90) => (text.length > max ? `${text.slice(0, max)}...` : text);

	async function confirmDelete() {
		const record = deleting;
		if (!record || remove.isPending) return;
		try {
			await remove.mutateAsync(record);
			toast('Fee plan deleted', 'success');
		} catch (error) {
			toast('Fee plan not deleted', 'error', feeProblemText(statusOf(error), isApiError(error) ? error.message : ''));
		} finally {
			deleting = null;
			await client().invalidateQueries({ queryKey: FEE_KEY });
		}
	}
</script>

<div class="flex flex-col gap-5" data-fee-list>
	{#if fees.isPending}
		<ul class="m-0 grid list-none gap-3 p-0" aria-hidden="true" data-fee-loading>
			{#each [0, 1] as placeholder (placeholder)}<li class="h-20 animate-pulse rounded-2xl border border-card-border/40 bg-mist-light/40"></li>{/each}
		</ul>
	{:else if fees.isError}
		<div data-fee-error role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
			<p class="m-0 font-body text-sm font-medium text-ink">{feeProblemText(statusOf(fees.error), isApiError(fees.error) ? fees.error.message : '')}</p>
			<button type="button" data-fee-retry onclick={() => fees.refetch()} class={BUTTON}>Try again</button>
		</div>
	{:else if all.length === 0}
		<div data-empty-state class="flex flex-col items-center gap-3 px-4 py-10 text-center">
			<h2 class="m-0 font-display text-xl font-semibold text-ink">No fee plans yet</h2>
			<p class="m-0 max-w-md text-sm text-muted">When you add one, it appears here and on your website.</p>
			{#if can.create}<a href={feeEditorHref(null, filter)} class="mt-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-surface no-underline hover:bg-feature">Add the first fee plan</a>{/if}
		</div>
	{:else}
		<div class="flex flex-wrap items-center gap-3">
			<input type="search" data-fee-search bind:value={search} placeholder="Search fees" aria-label="Search fees" class="w-full max-w-xs rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20" />
			<div role="group" aria-label="Show" class="inline-flex rounded-xl bg-surface p-1 shadow-[0_1px_2px_rgb(20_20_20/0.05)]">
				{#each [["all", "All"], ["ONLINE", "Online"], ["OFFLINE", "Offline"]] as [value, label] (value)}
					<button type="button" data-fee-filter={value} aria-pressed={filter === value} onclick={() => chooseFilter(value as FeeListFilter)} class={["cursor-pointer rounded-lg border-0 px-3.5 py-1.5 text-sm transition", filter === value ? "bg-brand font-medium text-surface" : "bg-transparent text-ink hover:bg-mist/60"]}>{label}</button>
				{/each}
			</div>
		</div>

		{#if filter === 'OFFLINE' && can.create && chambersWithoutPlan.length > 0}
			<p data-chambers-without-plan class="m-0 rounded-xl bg-mist px-4 py-3 text-sm text-ink">
				No plan yet for:
				{#each chambersWithoutPlan as chamber, index (chamber.id)}{index > 0 ? ', ' : ' '}<a href={`/dashboard/fees/new?filter=OFFLINE&chamber=${encodeURIComponent(chamber.id)}`} class="font-medium text-brand">{chamber.name.en}</a>{/each}.
				Their cards on the website show the fee only, without "What's included".
			</p>
		{/if}

		<div class="relative tbl:overflow-x-auto">
			<table role="table" class="block w-full tbl:table tbl:border-collapse tbl:text-left tbl:text-sm">
				<thead role="rowgroup" class="sr-only tbl:not-sr-only tbl:table-header-group">
					<tr role="row">
						{#each ['Plan', 'Type', 'Price', 'What is included', 'Highlight'] as heading (heading)}
							<th role="columnheader" scope="col" class="border-b border-line px-3 py-3 text-xs font-medium uppercase tracking-wide text-muted">{heading}</th>
						{/each}
						<th role="columnheader" scope="col" class="border-b border-line px-3 py-3 text-right text-xs font-medium uppercase tracking-wide text-muted">Actions</th>
					</tr>
				</thead>
				<tbody role="rowgroup" data-record-list class="grid gap-4 sm:grid-cols-2 tbl:table-row-group">
					{#each shown as item (item.id)}
						<tr role="row" data-record-row data-record-id={item.id} class="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2.5 rounded-2xl border border-card-border/40 bg-mist-light/30 p-4 xs:p-5 tbl:table-row tbl:rounded-none tbl:border-0 tbl:bg-transparent tbl:p-0">
							<td role="cell" class="col-span-2 min-w-0 {CELL}">
								<span data-record-title class="wrap-break-word font-display text-lg font-semibold leading-snug text-ink tbl:font-body tbl:text-sm tbl:leading-normal">{item.name.en}</span>
								{#if item.hasBangla && (item.name.bn.trim() || item.includedItems.some((x) => x.bn.trim()))}<span data-bangla-badge lang="bn" title="This plan has a Bangla version" class="ml-2 inline-block rounded-full bg-mist px-2 py-0.5 align-middle text-[0.7rem] font-medium leading-tight text-brand">বাংলা</span>{/if}
								{#if !item.showOnWebsite}<span data-fee-hidden title="Only you see this plan" class="ml-2 inline-block rounded-full bg-mist px-2 py-0.5 align-middle text-[0.7rem] font-medium leading-tight text-muted">Hidden</span>{/if}
								{#if item.type === 'OFFLINE' && chambers.isSuccess && !chamberOf(item)}<span data-fee-no-chamber title="No chamber has this plan's name. Edit the plan and choose its chamber again." class="ml-2 inline-block rounded-full bg-red-50 px-2 py-0.5 align-middle text-[0.7rem] font-medium leading-tight text-red-700">No chamber</span>{/if}
							</td>
							<td role="cell" data-label="Type" class="order-2 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-3 text-sm before:text-muted before:content-[attr(data-label)] tbl:block tbl:before:content-none {CELL}"><span class="min-w-0 text-ink">{item.type === "ONLINE" ? "Online" : "Offline"}</span></td>
							<td role="cell" data-label="Price" data-fee-price class="order-2 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-3 text-sm before:text-muted before:content-[attr(data-label)] tbl:block tbl:before:content-none {CELL}"><span class="min-w-0 text-ink">৳{(item.type === 'OFFLINE' && chamberOf(item)?.offlineFeeText) || item.priceText} {item.perLabel.en}</span></td>
							<td role="cell" data-label="What is included" class="order-2 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-3 text-sm before:text-muted before:content-[attr(data-label)] tbl:block tbl:before:content-none {CELL}"><span class="line-clamp-3 min-w-0 wrap-break-word text-ink">{clip(item.includedItems.map((x) => x.en).join(", "))}</span></td>
							<td role="cell" data-label="Highlight" data-fee-highlight class="order-2 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-3 text-sm before:text-muted before:content-[attr(data-label)] tbl:block tbl:before:content-none {CELL}"><span class="min-w-0 text-ink">{#if item.highlighted}<span class="inline-block rounded-full bg-feature px-2.5 py-0.5 text-xs font-medium text-surface">Featured</span>{:else}-{/if}</span></td>
							<td role="cell" class="order-3 col-span-2 mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 tbl:mt-0 tbl:table-cell tbl:whitespace-nowrap tbl:border-t-0 tbl:border-b tbl:border-line/60 tbl:px-3 tbl:py-3 tbl:text-right tbl:align-middle">
								<span class="inline-flex items-center gap-1">
									{#if can.change}
										<a href={feeEditorHref(item.id, filter)} data-edit aria-label={`Edit ${item.name.en}`} title="Edit" class="{ICON} no-underline">
											<Pencil class="size-4" strokeWidth={1.8} aria-hidden="true" />
										</a>
									{/if}
									{#if can.delete}
										<button type="button" data-fee-delete aria-label={`Delete ${item.name.en}`} title="Delete" disabled={remove.isPending} onclick={() => (deleting = item)} class="{ICON} text-red-600 hover:bg-red-50">
											<Trash2 class="size-4" strokeWidth={1.8} aria-hidden="true" />
										</button>
									{/if}
								</span>
							</td>
						</tr>
					{:else}
						<tr><td class="p-6 text-center text-sm text-muted" colspan="5" data-fee-none>No fee plans match.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p data-fee-summary class="m-0 font-body text-sm text-muted">Showing {shown.length === 0 ? 0 : 1} - {shown.length} of {all.length}</p>
	{/if}

	{#if deleting}
		<div class="fixed inset-0 z-55 grid place-items-center p-4" transition:fade={{ duration: 120 }}>
			<button type="button" tabindex="-1" aria-label="Close" onclick={() => (deleting = null)} class="absolute inset-0 m-0 cursor-default border-0 bg-ink/45 p-0"></button>
			<div data-fee-confirm role="alertdialog" aria-modal="true" aria-labelledby="fee-delete-title" aria-describedby="fee-delete-text" in:fly={{ y: 12, duration: 160 }} class="relative flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-surface p-6 shadow-2xl">
				<div class="flex flex-col gap-1.5">
					<h3 id="fee-delete-title" class="m-0 font-display text-lg font-semibold text-ink">Delete this fee plan?</h3>
					<p id="fee-delete-text" class="m-0 wrap-break-word font-body text-sm text-muted">{deleting.name.en} will be removed from the website. This cannot be undone.</p>
				</div>
				<div class="flex flex-col gap-2">
					<button type="button" data-fee-confirm-delete onclick={confirmDelete} disabled={remove.isPending} class="{PRIMARY} w-full">{remove.isPending ? 'Deleting...' : 'Delete'}</button>
					<button type="button" data-fee-confirm-cancel onclick={() => (deleting = null)} disabled={remove.isPending} class="{BUTTON} w-full">Keep it</button>
				</div>
			</div>
		</div>
	{/if}
</div>
