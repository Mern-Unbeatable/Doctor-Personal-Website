<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { fade, fly } from 'svelte/transition';
	import { createFaq, deleteFaq, FAQ_KEY, FAQ_PAGE_SIZE, listFaqs, queryKeys, swapFaqOrder, updateFaq } from '../../lib/api/api';
	import { setBackendUrl, type FaqRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { bodyFromForm, changesFromForm, emptyFaqForm, faqProblemText, formFromFaq, neighbour, validateFaqForm, type FaqForm, type FaqFormErrors } from '../../lib/faq/form';

	/**
	 * The FAQ of the website. The questions are kept by the backend: this screen reads and changes them there (axios + TanStack
	 * Query), with the token of whoever is signed in. The backend decides who may change them.
	 */
	interface Props {
		/** The backend's address, given by the server. */
		backendUrl: string;
	}

	let { backendUrl }: Props = $props();
	// Before the first request: the instance must know where the backend is.
	setBackendUrl(untrack(() => backendUrl));

	const FIELD =
		'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 aria-invalid:border-ink aria-invalid:ring-2 aria-invalid:ring-ink/20';
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-3.5 py-2 font-body text-sm font-medium text-brand transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-40';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';
	const ICON_BUTTON = 'grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg border border-card-border bg-transparent text-brand transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-35';
	const SWITCH =
		'relative h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-card-border transition-colors before:absolute before:left-0.5 before:top-0.5 before:size-5 before:rounded-full before:bg-surface before:shadow before:transition-transform checked:bg-brand checked:before:translate-x-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

	const client = () => getQueryClient();
	let page = $state(1);
	let editing = $state<{ id: string | null; form: FaqForm } | null>(null);
	let errors = $state<FaqFormErrors>({});
	let deleting = $state<FaqRecord | null>(null);

	const faqs = createQuery(() => ({ queryKey: queryKeys.faqs(page), queryFn: () => listFaqs(page) }), client);
	const list = $derived(faqs.data?.items ?? []);
	const total = $derived(faqs.data?.total ?? 0);
	const pages = $derived(Math.max(1, Math.ceil(total / (faqs.data?.limit ?? FAQ_PAGE_SIZE))));

	function toast(message: string, kind: 'success' | 'error', detail?: string) {
		window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));
	}

	function failure(error: unknown, what: string) {
		const status = isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0;
		toast(what, 'error', faqProblemText(status, isApiError(error) ? error.message : ''));
		// A question that is gone, or a list that changed meanwhile: read it again.
		if (status === 404) void client().invalidateQueries({ queryKey: FAQ_KEY });
	}

	const refresh = () => client().invalidateQueries({ queryKey: FAQ_KEY });

	const create = createMutation(() => ({ mutationFn: (form: FaqForm) => createFaq(bodyFromForm(form)) }), client);
	const update = createMutation(() => ({ mutationFn: (input: { record: FaqRecord; form: FaqForm }) => updateFaq(input.record.id, changesFromForm(input.record, input.form)) }), client);
	const remove = createMutation(() => ({ mutationFn: (record: FaqRecord) => deleteFaq(record.id) }), client);
	const swap = createMutation(() => ({ mutationFn: (pair: { a: FaqRecord; b: FaqRecord }) => swapFaqOrder(pair.a, pair.b) }), client);
	const busy = $derived(create.isPending || update.isPending || remove.isPending || swap.isPending);

	function startAdd() {
		editing = { id: null, form: emptyFaqForm() };
		errors = {};
	}

	function startEdit(record: FaqRecord) {
		editing = { id: record.id, form: formFromFaq(record) };
		errors = {};
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (!editing || busy) return;
		errors = validateFaqForm(editing.form);
		if (Object.keys(errors).length > 0) return;
		const { id, form } = editing;
		const record = id ? list.find((item) => item.id === id) : undefined;
		try {
			if (id && record) {
				if (Object.keys(changesFromForm(record, form)).length === 0) {
					editing = null;
					return;
				}
				await update.mutateAsync({ record, form });
				toast('Question saved', 'success', 'The website shows the new text.');
			} else {
				await create.mutateAsync(form);
				toast('Question added', 'success', 'It is on the FAQ page now.');
			}
			editing = null;
			await refresh();
		} catch (error) {
			failure(error, id ? 'Question not saved' : 'Question not added');
		}
	}

	async function move(record: FaqRecord, direction: 'up' | 'down') {
		const other = neighbour(list, record.id, direction);
		if (!other || busy) return;
		try {
			await swap.mutateAsync({ a: record, b: other });
		} catch (error) {
			failure(error, 'Order not changed');
		} finally {
			await refresh();
		}
	}

	async function confirmDelete() {
		const record = deleting;
		if (!record || busy) return;
		try {
			await remove.mutateAsync(record);
			deleting = null;
			toast('Question deleted', 'success');
			// The last question on a later page leaves that page empty: go back one.
			if (list.length === 1 && page > 1) page -= 1;
		} catch (error) {
			deleting = null;
			failure(error, 'Question not deleted');
		} finally {
			await refresh();
		}
	}

	const clip = (text: string, max = 140) => (text.length > max ? `${text.slice(0, max)}...` : text);
	const signedOut = $derived(isApiError(faqs.error) && faqs.error.status === 401);
</script>

<div class="flex min-w-0 flex-col gap-5" data-faq-manager>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<p class="m-0 font-body text-sm text-muted" data-faq-count aria-live="polite">
			{#if faqs.isPending}Loading the questions...{:else if faqs.isError}&nbsp;{:else}{total} {total === 1 ? 'question' : 'questions'}{/if}
		</p>
		<button type="button" data-faq-add onclick={startAdd} disabled={editing !== null} class={PRIMARY}>Add a question</button>
	</div>

	{#if editing}
		<form data-faq-form onsubmit={save} novalidate class="flex flex-col gap-4 rounded-2xl border border-card-border/40 bg-mist-light/30 p-5" aria-label={editing.id ? 'Edit question' : 'Add a question'}>
			<h2 class="m-0 font-display text-lg font-semibold text-ink">{editing.id ? 'Edit question' : 'Add a question'}</h2>
			<div class="grid gap-4 md:grid-cols-2">
				<label class="flex flex-col gap-1.5">
					<span class="font-body text-sm font-medium text-ink">Question (English)</span>
					<input name="questionEn" data-faq-question-en bind:value={editing.form.questionEn} autocomplete="off" aria-invalid={errors.questionEn ? 'true' : undefined} class={FIELD} />
					{#if errors.questionEn}<span data-faq-error="questionEn" role="alert" class="text-sm font-medium text-ink">{errors.questionEn}</span>{/if}
				</label>
				<label class="flex flex-col gap-1.5">
					<span class="font-body text-sm font-medium text-ink">Question (Bangla)</span>
					<input name="questionBn" data-faq-question-bn bind:value={editing.form.questionBn} lang="bn" autocomplete="off" aria-invalid={errors.questionBn ? 'true' : undefined} class={FIELD} />
					{#if errors.questionBn}<span data-faq-error="questionBn" role="alert" class="text-sm font-medium text-ink">{errors.questionBn}</span>{/if}
				</label>
				<label class="flex flex-col gap-1.5">
					<span class="font-body text-sm font-medium text-ink">Answer (English)</span>
					<textarea name="answerEn" data-faq-answer-en bind:value={editing.form.answerEn} rows="5" aria-invalid={errors.answerEn ? 'true' : undefined} class="{FIELD} resize-y"></textarea>
					{#if errors.answerEn}<span data-faq-error="answerEn" role="alert" class="text-sm font-medium text-ink">{errors.answerEn}</span>{/if}
				</label>
				<label class="flex flex-col gap-1.5">
					<span class="font-body text-sm font-medium text-ink">Answer (Bangla)</span>
					<textarea name="answerBn" data-faq-answer-bn bind:value={editing.form.answerBn} lang="bn" rows="5" aria-invalid={errors.answerBn ? 'true' : undefined} class="{FIELD} resize-y"></textarea>
					{#if errors.answerBn}<span data-faq-error="answerBn" role="alert" class="text-sm font-medium text-ink">{errors.answerBn}</span>{/if}
				</label>
			</div>
			<label class="inline-flex w-fit cursor-pointer items-center gap-3 font-body text-sm font-medium text-ink">
				<input type="checkbox" role="switch" data-faq-home bind:checked={editing.form.onHomePage} class={SWITCH} />
				Show on the home page
			</label>
			<div class="flex flex-wrap gap-2">
				<button type="submit" data-faq-save disabled={busy} class={PRIMARY}>{busy ? 'Saving...' : editing.id ? 'Save changes' : 'Add question'}</button>
				<button type="button" data-faq-cancel onclick={() => (editing = null)} disabled={busy} class={BUTTON}>Cancel</button>
			</div>
		</form>
	{/if}

	{#if faqs.isPending}
		<ul class="m-0 grid list-none gap-3 p-0" aria-hidden="true" data-faq-loading>
			{#each [0, 1, 2] as placeholder (placeholder)}
				<li class="h-24 animate-pulse rounded-2xl border border-card-border/40 bg-mist-light/40"></li>
			{/each}
		</ul>
	{:else if faqs.isError}
		<div data-faq-error-state role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
			<p class="m-0 font-body text-sm font-medium text-ink">
				{signedOut ? 'Your sign-in has ended. Please sign in again.' : faqProblemText(isApiError(faqs.error) && !faqs.error.isNetworkError ? faqs.error.status : 0, isApiError(faqs.error) ? faqs.error.message : '')}
			</p>
			{#if signedOut}
				<a href="/login" class="{PRIMARY} no-underline">Sign in</a>
			{:else}
				<button type="button" data-faq-retry onclick={() => faqs.refetch()} class={BUTTON}>Try again</button>
			{/if}
		</div>
	{:else}
		<ul class="m-0 grid list-none gap-3 p-0" aria-label="Questions">
			{#each list as item, index (item.id)}
				<li data-faq-row data-id={item.id} class="grid min-w-0 gap-3 rounded-2xl border border-card-border/40 bg-mist-light/30 p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
					<div class="flex min-w-0 flex-col gap-1">
						<div class="flex flex-wrap items-center gap-2">
							<span aria-hidden="true" class="grid size-7 shrink-0 place-items-center rounded-full bg-mist font-body text-xs font-semibold text-brand">{(page - 1) * (faqs.data?.limit ?? FAQ_PAGE_SIZE) + index + 1}</span>
							<span data-faq-question class="wrap-break-word font-display text-base font-semibold text-ink">{item.question.en}</span>
							{#if item.onHomePage}<span data-faq-home-badge class="rounded-full bg-brand px-2.5 py-0.5 font-body text-xs font-medium text-surface">Home page</span>{/if}
						</div>
						<span lang="bn" data-faq-question-bn-text class="wrap-break-word font-body text-sm text-muted">{item.question.bn}</span>
						<span data-faq-answer class="wrap-break-word font-body text-sm text-ink">{clip(item.answer.en)}</span>
					</div>
					<div class="flex flex-wrap items-center gap-2">
						<button type="button" data-faq-up aria-label="Move up" title="Move up" disabled={busy || index === 0} onclick={() => move(item, 'up')} class={ICON_BUTTON}>
							<svg viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5-5 5 5"></path></svg>
						</button>
						<button type="button" data-faq-down aria-label="Move down" title="Move down" disabled={busy || index === list.length - 1} onclick={() => move(item, 'down')} class={ICON_BUTTON}>
							<svg viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 5 5 5-5"></path></svg>
						</button>
						<button type="button" data-faq-edit onclick={() => startEdit(item)} disabled={busy} class={BUTTON}>Edit</button>
						<button type="button" data-faq-delete onclick={() => (deleting = item)} disabled={busy} class={BUTTON}>Delete</button>
					</div>
				</li>
			{:else}
				<li data-faq-empty class="rounded-2xl border border-card-border/40 p-6 text-center font-body text-sm text-muted">No questions yet. Add the first one.</li>
			{/each}
		</ul>

		{#if pages > 1}
			<nav class="flex flex-wrap items-center justify-between gap-3" aria-label="Pages" data-faq-pager>
				<span class="font-body text-sm text-muted">Showing {faqs.data?.showingFrom} to {faqs.data?.showingTo} of {total}</span>
				<div class="flex gap-2">
					<button type="button" data-faq-prev disabled={page <= 1} onclick={() => (page -= 1)} class={BUTTON}>Previous</button>
					<button type="button" data-faq-next disabled={page >= pages} onclick={() => (page += 1)} class={BUTTON}>Next</button>
				</div>
			</nav>
		{/if}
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
