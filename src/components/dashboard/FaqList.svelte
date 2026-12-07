<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { fade, fly } from 'svelte/transition';
	import { FAQ_KEY, FAQ_PAGE_SIZE, deleteFaq, listFaqs, swapFaqOrder } from '../../lib/api/api';
	import { setBackendUrl, type FaqRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { PAGE_SIZE, clampPage, pageCount, pageRange } from '../../lib/dashboard/pagination';
	import { faqProblemText, neighbour } from '../../lib/faq/form';

	/** The FAQ of the website. The questions are kept by the backend: this list reads them there and the bin deletes there. */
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
	let page = $state(1);
	let deleting = $state<FaqRecord | null>(null);

	/** Every question (the backend gives at most 50 at a time), in the doctor's order. */
	const faqs = createQuery(
		() => ({
			queryKey: [...FAQ_KEY, 'all'],
			queryFn: async () => {
				const first = await listFaqs(1, FAQ_PAGE_SIZE);
				const items = [...first.items];
				for (let next = 2; items.length < first.total && next <= 20; next += 1) items.push(...(await listFaqs(next, FAQ_PAGE_SIZE)).items);
				return items;
			},
		}),
		client,
	);
	const all = $derived(faqs.data ?? []);
	const matching = $derived(all.filter((item) => `${item.question.en} ${item.question.bn} ${item.answer.en}`.toLowerCase().includes(search.trim().toLowerCase())));
	const pages = $derived(pageCount(matching.length));
	const current = $derived(clampPage(page, pages));
	const shown = $derived(matching.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE));
	const range = $derived(pageRange(current, matching.length));

	const swap = createMutation(() => ({ mutationFn: (pair: { a: FaqRecord; b: FaqRecord }) => swapFaqOrder(pair.a, pair.b) }), client);
	const remove = createMutation(() => ({ mutationFn: (record: FaqRecord) => deleteFaq(record.id) }), client);
	const busy = $derived(swap.isPending || remove.isPending);
	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));
	const statusOf = (error: unknown) => (isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0);
	const clip = (text: string, max = 100) => (text.length > max ? `${text.slice(0, max)}...` : text);
	const refresh = () => client().invalidateQueries({ queryKey: FAQ_KEY });

	async function move(record: FaqRecord, direction: 'up' | 'down') {
		const other = neighbour(all, record.id, direction);
		if (!other || busy) return;
		try {
			await swap.mutateAsync({ a: record, b: other });
		} catch (error) {
			toast('Order not changed', 'error', faqProblemText(statusOf(error), isApiError(error) ? error.message : ''));
		} finally {
			await refresh();
		}
	}

	async function confirmDelete() {
		const record = deleting;
		if (!record || busy) return;
		try {
			await remove.mutateAsync(record);
			toast('Question deleted', 'success');
		} catch (error) {
			toast('Question not deleted', 'error', faqProblemText(statusOf(error), isApiError(error) ? error.message : ''));
		} finally {
			deleting = null;
			await refresh();
		}
	}
</script>

<div class="flex flex-col gap-5" data-faq-list>
	{#if faqs.isPending}
		<ul class="m-0 grid list-none gap-3 p-0" aria-hidden="true" data-faq-loading>
			{#each [0, 1, 2] as placeholder (placeholder)}<li class="h-16 animate-pulse rounded-2xl border border-card-border/40 bg-mist-light/40"></li>{/each}
		</ul>
	{:else if faqs.isError}
		<div data-faq-error-state role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
			<p class="m-0 font-body text-sm font-medium text-ink">{statusOf(faqs.error) === 401 ? 'Your sign-in has ended. Please sign in again.' : faqProblemText(statusOf(faqs.error), isApiError(faqs.error) ? faqs.error.message : '')}</p>
			{#if statusOf(faqs.error) === 401}<a href="/login" class="{PRIMARY} no-underline">Sign in</a>{:else}<button type="button" data-faq-retry onclick={() => faqs.refetch()} class={BUTTON}>Try again</button>{/if}
		</div>
	{:else if all.length === 0}
		<div data-empty-state class="flex flex-col items-center gap-3 px-4 py-10 text-center">
			<h2 class="m-0 font-display text-xl font-semibold text-ink">No faq yet</h2>
			<p class="m-0 max-w-md text-sm text-muted">When you add one, it appears here and on your website.</p>
			{#if can.create}<a href="/dashboard/faq/new" class="mt-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-surface no-underline hover:bg-feature">Add the first question</a>{/if}
		</div>
	{:else}
		<input type="search" data-faq-search bind:value={search} oninput={() => (page = 1)} placeholder="Search faq" aria-label="Search faq" class="w-full max-w-xs rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20" />

		<div class="relative tbl:overflow-x-auto">
			<table role="table" class="block w-full tbl:table tbl:border-collapse tbl:text-left tbl:text-sm">
				<thead role="rowgroup" class="sr-only tbl:not-sr-only tbl:table-header-group">
					<tr role="row">
						<th role="columnheader" scope="col" class="border-b border-line px-3 py-3 text-xs font-medium uppercase tracking-wide text-muted">Question</th>
						<th role="columnheader" scope="col" class="border-b border-line px-3 py-3 text-xs font-medium uppercase tracking-wide text-muted">Answer</th>
						<th role="columnheader" scope="col" class="border-b border-line px-3 py-3 text-right text-xs font-medium uppercase tracking-wide text-muted">Actions</th>
					</tr>
				</thead>
				<tbody role="rowgroup" data-record-list class="grid gap-4 sm:grid-cols-2 tbl:table-row-group">
					{#each shown as item (item.id)}
						<tr role="row" data-record-row data-faq-row data-record-id={item.id} class="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2.5 rounded-2xl border border-card-border/40 bg-mist-light/30 p-4 xs:p-5 tbl:table-row tbl:rounded-none tbl:border-0 tbl:bg-transparent tbl:p-0">
							<td role="cell" class="col-span-2 min-w-0 {CELL}">
								<span data-record-title data-faq-question class="wrap-break-word font-display text-lg font-semibold leading-snug text-ink tbl:font-body tbl:text-sm tbl:leading-normal">{item.question.en}</span>
								{#if item.question.bn.trim() || item.answer.bn.trim()}<span data-bangla-badge lang="bn" title="This record has a Bangla version" class="ml-2 inline-block rounded-full bg-mist px-2 py-0.5 align-middle text-[0.7rem] font-medium leading-tight text-brand">বাংলা</span>{/if}
							</td>
							<td role="cell" data-label="Answer" class="order-2 col-span-2 grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-3 text-sm before:text-muted before:content-[attr(data-label)] tbl:before:content-none {CELL}"><span data-faq-answer class="line-clamp-3 min-w-0 wrap-break-word text-ink">{clip(item.answer.en)}</span></td>
							<td role="cell" class="order-3 col-span-2 mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 tbl:mt-0 tbl:table-cell tbl:whitespace-nowrap tbl:border-t-0 tbl:border-b tbl:border-line/60 tbl:px-3 tbl:py-3 tbl:text-right tbl:align-middle">
								<a href="/faq" target="_blank" rel="noopener" aria-label={`View ${item.question.en} on the website`} class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-brand no-underline transition hover:bg-mist/60 tbl:mr-1 tbl:size-8 tbl:justify-center tbl:p-0">
									<svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"></path><path d="M10 14 21 3"></path><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path></svg>
									<span class="tbl:sr-only">View</span>
								</a>
								<span class="inline-flex items-center gap-1">
									{#if can.change}
										<button type="button" data-faq-up aria-label={`Move ${item.question.en} up`} title="Move up" disabled={busy || search.trim() !== '' || all[0]?.id === item.id} onclick={() => move(item, 'up')} class={ICON}>
											<svg viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5-5 5 5"></path></svg>
										</button>
										<button type="button" data-faq-down aria-label={`Move ${item.question.en} down`} title="Move down" disabled={busy || search.trim() !== '' || all[all.length - 1]?.id === item.id} onclick={() => move(item, 'down')} class={ICON}>
											<svg viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 5 5 5-5"></path></svg>
										</button>
										<a href={`/dashboard/faq/${encodeURIComponent(item.id)}`} data-edit aria-label={`Edit ${item.question.en}`} title="Edit" class="{ICON} no-underline">
											<svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>
										</a>
									{/if}
									{#if can.delete}
										<button type="button" data-faq-delete aria-label={`Delete ${item.question.en}`} title="Delete" disabled={busy} onclick={() => (deleting = item)} class="{ICON} text-red-600 hover:bg-red-50">
											<svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="m6 6 1 14h10l1-14"></path><path d="M10 11v6M14 11v6"></path></svg>
										</button>
									{/if}
								</span>
							</td>
						</tr>
					{:else}
						<tr><td class="p-6 text-center text-sm text-muted" colspan="3" data-faq-none>No faq match.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>

		<div class="flex flex-wrap items-center justify-between gap-3">
			<p data-faq-summary class="m-0 font-body text-sm text-muted">Showing {range.from} - {range.to} of {range.total}</p>
			{#if pages > 1}
				<nav aria-label="Pages" data-faq-pager class="flex flex-wrap items-center gap-2">
					<button type="button" data-faq-prev disabled={current <= 1} onclick={() => (page = current - 1)} class={BUTTON}>Prev</button>
					{#each Array.from({ length: pages }, (_, index) => index + 1) as number (number)}
						<button type="button" data-faq-page={number} aria-current={number === current ? 'page' : undefined} onclick={() => (page = number)} class={['cursor-pointer rounded-lg border px-3.5 py-2 font-body text-sm font-medium transition', number === current ? 'border-brand bg-brand text-surface' : 'border-card-border bg-transparent text-brand hover:bg-mist/60']}>{number}</button>
					{/each}
					<button type="button" data-faq-next disabled={current >= pages} onclick={() => (page = current + 1)} class={BUTTON}>Next</button>
				</nav>
			{/if}
		</div>
	{/if}

	{#if deleting}
		<div class="fixed inset-0 z-55 grid place-items-center p-4" transition:fade={{ duration: 120 }}>
			<button type="button" tabindex="-1" aria-label="Close" onclick={() => (deleting = null)} class="absolute inset-0 m-0 cursor-default border-0 bg-ink/45 p-0"></button>
			<div data-faq-confirm role="alertdialog" aria-modal="true" aria-labelledby="faq-delete-title" aria-describedby="faq-delete-text" in:fly={{ y: 12, duration: 160 }} class="relative flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-surface p-6 shadow-2xl">
				<div class="flex flex-col gap-1.5">
					<h3 id="faq-delete-title" class="m-0 font-display text-lg font-semibold text-ink">Delete this question?</h3>
					<p id="faq-delete-text" class="m-0 wrap-break-word font-body text-sm text-muted">"{deleting.question.en}" will be removed from the website. This cannot be undone.</p>
				</div>
				<div class="flex flex-col gap-2">
					<button type="button" data-faq-confirm-delete onclick={confirmDelete} disabled={busy} class="{PRIMARY} w-full">{remove.isPending ? 'Deleting...' : 'Delete'}</button>
					<button type="button" data-faq-confirm-cancel onclick={() => (deleting = null)} disabled={busy} class="{BUTTON} w-full">Keep it</button>
				</div>
			</div>
		</div>
	{/if}
</div>
