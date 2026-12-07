<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { FAQ_KEY, createFaq, getFaq, queryKeys, updateFaq } from '../../lib/api/api';
	import { setBackendUrl, type FaqRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { bodyFromForm, changesFromForm, emptyFaqForm, faqProblemText, formFromFaq, validateFaqForm, type FaqForm, type FaqFormErrors } from '../../lib/faq/form';

	/** Add or change a question. It is kept by the backend, in both languages. */
	interface Props {
		backendUrl: string;
		/** The question being changed, or null for a new one. */
		id: string | null;
	}

	let { backendUrl, id }: Props = $props();
	setBackendUrl(untrack(() => backendUrl));

	const client = () => getQueryClient();
	const FLASH_KEY = 'dr-flash';
	const FIELD =
		'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-3 font-body text-[0.95rem] text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 aria-invalid:border-ink aria-invalid:ring-2 aria-invalid:ring-ink/20';
	const LABEL = 'font-body text-sm font-medium text-ink';
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-5 py-2.5 font-body text-sm font-medium text-ink no-underline transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-50';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';

	let tab = $state<'en' | 'bn'>('en');
	let form = $state<FaqForm>(emptyFaqForm());
	let errors = $state<FaqFormErrors>({});
	let loaded = $state<FaqRecord | null>(null);

	const existing = createQuery(() => ({ queryKey: queryKeys.faqItem(id ?? 'new'), queryFn: () => getFaq(id!), enabled: id !== null, staleTime: 0 }), client);

	// The saved question arrives from the backend: the form takes it once.
	$effect(() => {
		const record = existing.data;
		if (!record || loaded) return;
		untrack(() => {
			loaded = record;
			form = formFromFaq(record);
		});
	});

	const save = createMutation(
		() => ({
			mutationFn: async () => {
				if (id && loaded) return updateFaq(id, changesFromForm(loaded, form));
				return createFaq(bodyFromForm(form));
			},
		}),
		client,
	);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (save.isPending || (id && !loaded)) return;
		errors = validateFaqForm(form);
		if (Object.keys(errors).length > 0) {
			tab = errors.questionEn || errors.answerEn ? 'en' : 'bn';
			return;
		}
		try {
			if (!(id && loaded && Object.keys(changesFromForm(loaded, form)).length === 0)) await save.mutateAsync();
			await client().invalidateQueries({ queryKey: FAQ_KEY });
			sessionStorage.setItem(FLASH_KEY, id ? 'Question saved.' : 'Question added.');
			window.location.assign('/dashboard/faq');
		} catch (error) {
			const status = isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0;
			toast(id ? 'Question not saved' : 'Question not added', 'error', faqProblemText(status, isApiError(error) ? error.message : ''));
		}
	}
</script>

{#if id && existing.isPending && !loaded}
	<p data-faq-loading class="m-0 font-body text-sm text-muted">Loading the question...</p>
{:else if id && existing.isError}
	<div data-faq-error-state role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
		<p class="m-0 font-body text-sm font-medium text-ink">{isApiError(existing.error) && existing.error.status === 404 ? 'That question no longer exists.' : faqProblemText(isApiError(existing.error) && !existing.error.isNetworkError ? existing.error.status : 0, isApiError(existing.error) ? existing.error.message : '')}</p>
		<a href="/dashboard/faq" class={BUTTON}>Back to the FAQ</a>
	</div>
{:else}
	<div role="tablist" aria-label="Language of this content" data-language-tabs class="mb-5 inline-flex rounded-xl bg-surface p-1 shadow-[0_1px_2px_rgb(20_20_20/0.05)]">
		<button type="button" role="tab" data-language-tab="en" aria-selected={tab === 'en'} onclick={() => (tab = 'en')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', tab === 'en' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>English</button>
		<button type="button" role="tab" data-language-tab="bn" lang="bn" aria-selected={tab === 'bn'} onclick={() => (tab = 'bn')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', tab === 'bn' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>বাংলা (Bangla)</button>
	</div>

	<form data-faq-form onsubmit={submit} novalidate class="flex flex-col gap-6">
		<div class="flex flex-col gap-6 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
			<div data-en-panel hidden={tab !== 'en'} class="flex flex-col gap-6">
				<label data-field data-key="question" class="flex flex-col gap-2">
					<span class={LABEL}>Question *</span>
					<input data-input data-faq-question-en bind:value={form.questionEn} autocomplete="off" aria-invalid={errors.questionEn ? 'true' : undefined} class={FIELD} />
					{#if errors.questionEn}<span data-faq-error="questionEn" role="alert" class="text-sm font-medium text-ink">{errors.questionEn}</span>{/if}
				</label>
				<label data-field data-key="answer" class="flex flex-col gap-2">
					<span class={LABEL}>Answer *</span>
					<textarea data-input data-faq-answer-en bind:value={form.answerEn} rows="6" aria-invalid={errors.answerEn ? 'true' : undefined} class="{FIELD} resize-y"></textarea>
					{#if errors.answerEn}<span data-faq-error="answerEn" role="alert" class="text-sm font-medium text-ink">{errors.answerEn}</span>{/if}
				</label>
			</div>
			<div data-bn-panel hidden={tab !== 'bn'} class="flex flex-col gap-6" lang="bn">
				<p data-bangla-note class="m-0 rounded-xl bg-mist px-4 py-3 font-body text-sm text-brand" lang="en">The website shows the question and the answer in the visitor's language, so the Bangla text is needed too.</p>
				<label class="flex flex-col gap-2">
					<span class={LABEL}>প্রশ্ন *</span>
					<span class="font-body text-xs text-muted" lang="en">English: {form.questionEn || '-'}</span>
					<input data-faq-question-bn bind:value={form.questionBn} autocomplete="off" aria-invalid={errors.questionBn ? 'true' : undefined} class={FIELD} />
					{#if errors.questionBn}<span data-faq-error="questionBn" role="alert" lang="en" class="text-sm font-medium text-ink">{errors.questionBn}</span>{/if}
				</label>
				<label class="flex flex-col gap-2">
					<span class={LABEL}>উত্তর *</span>
					<textarea data-faq-answer-bn bind:value={form.answerBn} rows="6" aria-invalid={errors.answerBn ? 'true' : undefined} class="{FIELD} resize-y"></textarea>
					{#if errors.answerBn}<span data-faq-error="answerBn" role="alert" lang="en" class="text-sm font-medium text-ink">{errors.answerBn}</span>{/if}
				</label>
			</div>
		</div>
		<div class="flex flex-wrap gap-3">
			<a href="/dashboard/faq" data-faq-cancel class={BUTTON}>Cancel</a>
			<button type="submit" data-save data-faq-save disabled={save.isPending} class={PRIMARY}>{save.isPending ? 'Saving...' : id ? 'Save changes' : 'Add question'}</button>
		</div>
	</form>
{/if}
