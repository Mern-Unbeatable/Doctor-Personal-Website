<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { fade, fly } from 'svelte/transition';
	import { EXPERTISE_KEY, deleteExpertise, getExpertiseItem, listExpertise, queryKeys } from '../../lib/api/api';
	import { setBackendUrl, type ExpertiseListItem } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { expertiseProblemText } from '../../lib/expertise/form';

	/** The areas of expertise. They are kept by the backend: this list reads them there and the bin deletes there. */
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
	const LABELLED = `order-2 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-3 text-sm before:text-muted before:content-[attr(data-label)] tbl:block tbl:before:content-none ${CELL}`;

	let search = $state('');
	let deleting = $state<ExpertiseListItem | null>(null);

	const areas = createQuery(() => ({ queryKey: queryKeys.expertise(), queryFn: listExpertise }), client);
	const all = $derived(areas.data?.items ?? []);
	const titleOf = (item: ExpertiseListItem) => item.title.en;
	// The list does not say how many sections an area has: each area is read once for that.
	const counts = createQuery(
		() => ({
			queryKey: [...EXPERTISE_KEY, 'counts', all.map((item) => `${item.id}:${item.updatedAt}`).join()],
			queryFn: async () => Object.fromEntries(await Promise.all(all.map(async (item) => [item.id, String((await getExpertiseItem(item.id)).sections.length)]))) as Record<string, string>,
			enabled: all.length > 0,
		}),
		client,
	);
	const shown = $derived(all.filter((item) => `${item.title.en} ${item.title.bn} ${item.slug}`.toLowerCase().includes(search.trim().toLowerCase())));

	const remove = createMutation(() => ({ mutationFn: (record: ExpertiseListItem) => deleteExpertise(record.id) }), client);
	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));
	const statusOf = (error: unknown) => (isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0);
	const day = (iso: string) => iso.slice(0, 10);

	async function confirmDelete() {
		const record = deleting;
		if (!record || remove.isPending) return;
		try {
			await remove.mutateAsync(record);
			toast('Area deleted', 'success');
		} catch (error) {
			toast('Area not deleted', 'error', expertiseProblemText(statusOf(error), isApiError(error) ? error.message : ''));
		} finally {
			deleting = null;
			await client().invalidateQueries({ queryKey: EXPERTISE_KEY });
		}
	}
</script>

<div class="flex flex-col gap-5" data-expertise-list>
	{#if areas.isPending}
		<ul class="m-0 grid list-none gap-3 p-0" aria-hidden="true" data-expertise-loading>
			{#each [0, 1] as placeholder (placeholder)}<li class="h-20 animate-pulse rounded-2xl border border-card-border/40 bg-mist-light/40"></li>{/each}
		</ul>
	{:else if areas.isError}
		<div data-expertise-error role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
			<p class="m-0 font-body text-sm font-medium text-ink">{expertiseProblemText(statusOf(areas.error), isApiError(areas.error) ? areas.error.message : '')}</p>
			<button type="button" data-expertise-retry onclick={() => areas.refetch()} class={BUTTON}>Try again</button>
		</div>
	{:else if all.length === 0}
		<div data-empty-state class="flex flex-col items-center gap-3 px-4 py-10 text-center">
			<h2 class="m-0 font-display text-xl font-semibold text-ink">No areas yet</h2>
			<p class="m-0 max-w-md text-sm text-muted">When you add one, it appears here and on your website.</p>
			{#if can.create}<a href="/dashboard/expertise/new" class="mt-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-surface no-underline hover:bg-feature">Add the first area</a>{/if}
		</div>
	{:else}
		<input type="search" data-expertise-search bind:value={search} placeholder="Search areas" aria-label="Search areas" class="w-full max-w-xs rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20" />

		<div class="relative tbl:overflow-x-auto">
			<table role="table" class="block w-full tbl:table tbl:border-collapse tbl:text-left tbl:text-sm">
				<thead role="rowgroup" class="sr-only tbl:not-sr-only tbl:table-header-group">
					<tr role="row">
						<th role="columnheader" scope="col" class="border-b border-line px-3 py-3 text-xs font-medium uppercase tracking-wide text-muted"><span class="sr-only">Area</span></th>
						<th role="columnheader" scope="col" class="border-b border-line px-3 py-3 text-xs font-medium uppercase tracking-wide text-muted">Title</th>
						<th role="columnheader" scope="col" class="border-b border-line px-3 py-3 text-xs font-medium uppercase tracking-wide text-muted">Sections</th>
						<th role="columnheader" scope="col" class="border-b border-line px-3 py-3 text-xs font-medium uppercase tracking-wide text-muted">Status</th>
						<th role="columnheader" scope="col" class="border-b border-line px-3 py-3 text-right text-xs font-medium uppercase tracking-wide text-muted">Actions</th>
					</tr>
				</thead>
				<tbody role="rowgroup" data-record-list class="grid gap-4 sm:grid-cols-2 tbl:table-row-group">
					{#each shown as item, index (item.id)}
						<tr role="row" data-record-row data-record-id={item.id} class="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2.5 rounded-2xl border border-card-border/40 bg-mist-light/30 p-4 xs:p-5 tbl:table-row tbl:rounded-none tbl:border-0 tbl:bg-transparent tbl:p-0">
							<td role="cell" class="col-start-1 row-start-1 {CELL}">
								{#if item.imageUrl}<img data-expertise-thumb src={item.imageUrl} alt="" width="56" height="56" loading="lazy" class="size-14 shrink-0 rounded-xl object-cover tbl:size-10 tbl:rounded-lg" />{:else}<span class="inline-block size-14 rounded-xl bg-mist tbl:size-10 tbl:rounded-lg"></span>{/if}
							</td>
							<td role="cell" class="col-start-2 row-start-1 self-center min-w-0 {CELL}">
								<span data-record-title class="wrap-break-word font-display text-lg font-semibold leading-snug text-ink tbl:font-body tbl:text-sm tbl:leading-normal">{titleOf(item)}</span>
								{#if item.hasBangla && item.title.bn.trim()}<span data-bangla-badge lang="bn" title="This record has a Bangla version" class="ml-2 inline-block rounded-full bg-mist px-2 py-0.5 align-middle text-[0.7rem] font-medium leading-tight text-brand">বাংলা</span>{/if}
							</td>
							<td role="cell" data-label="Sections" class="order-2 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-3 text-sm before:text-muted before:content-[attr(data-label)] tbl:before:content-none {CELL}"><span class="line-clamp-3 min-w-0 wrap-break-word text-ink">{counts.data?.[item.id] ?? '...'}</span></td>
							<td role="cell" data-label="Status" class="order-1 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-3 before:text-sm before:text-muted before:content-[attr(data-label)] tbl:before:content-none {CELL}"><span class="justify-self-start"><span data-status-badge="published" class="inline-block whitespace-nowrap rounded-full bg-brand-soft/25 px-2.5 py-1 text-xs font-medium text-brand">Published</span></span></td>
							<td role="cell" class="order-3 col-span-2 mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 tbl:mt-0 tbl:table-cell tbl:whitespace-nowrap tbl:border-t-0 tbl:border-b tbl:border-line/60 tbl:px-3 tbl:py-3 tbl:text-right tbl:align-middle">
								<a href={`/areas-of-expertise/${item.slug}`} target="_blank" rel="noopener" aria-label={`View ${titleOf(item)} on the website`} class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-brand no-underline transition hover:bg-mist/60 tbl:mr-1 tbl:size-8 tbl:justify-center tbl:p-0">
									<svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"></path><path d="M10 14 21 3"></path><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path></svg>
									<span class="tbl:sr-only">View</span>
								</a>
								<span class="inline-flex items-center gap-1">
									{#if can.change}
										<a href={`/dashboard/expertise/${encodeURIComponent(item.id)}`} data-edit aria-label={`Edit ${titleOf(item)}`} title="Edit" class="{ICON} no-underline">
											<svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>
										</a>
									{/if}
									{#if can.delete}
										<button type="button" data-expertise-delete aria-label={`Delete ${titleOf(item)}`} title="Delete" disabled={remove.isPending} onclick={() => (deleting = item)} class="{ICON} text-red-600 hover:bg-red-50">
											<svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="m6 6 1 14h10l1-14"></path><path d="M10 11v6M14 11v6"></path></svg>
										</button>
									{/if}
								</span>
							</td>
						</tr>
					{:else}
						<tr><td class="p-6 text-center text-sm text-muted" colspan="5" data-expertise-none>No areas match.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p data-expertise-summary class="m-0 font-body text-sm text-muted">Showing {shown.length === 0 ? 0 : 1} - {shown.length} of {all.length}</p>
	{/if}

	{#if deleting}
		<div class="fixed inset-0 z-55 grid place-items-center p-4" transition:fade={{ duration: 120 }}>
			<button type="button" tabindex="-1" aria-label="Close" onclick={() => (deleting = null)} class="absolute inset-0 m-0 cursor-default border-0 bg-ink/45 p-0"></button>
			<div data-expertise-confirm role="alertdialog" aria-modal="true" aria-labelledby="expertise-delete-title" aria-describedby="expertise-delete-text" in:fly={{ y: 12, duration: 160 }} class="relative flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-surface p-6 shadow-2xl">
				<div class="flex flex-col gap-1.5">
					<h3 id="expertise-delete-title" class="m-0 font-display text-lg font-semibold text-ink">Delete this area?</h3>
					<p id="expertise-delete-text" class="m-0 wrap-break-word font-body text-sm text-muted">{deleting.title.en} and its page will be removed from the website. This cannot be undone.</p>
				</div>
				<div class="flex flex-col gap-2">
					<button type="button" data-expertise-confirm-delete onclick={confirmDelete} disabled={remove.isPending} class="{PRIMARY} w-full">{remove.isPending ? 'Deleting...' : 'Delete'}</button>
					<button type="button" data-expertise-confirm-cancel onclick={() => (deleting = null)} disabled={remove.isPending} class="{BUTTON} w-full">Keep it</button>
				</div>
			</div>
		</div>
	{/if}
</div>
