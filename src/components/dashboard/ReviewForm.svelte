<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { REVIEW_KEY, createReview, getReview, queryKeys, updateReview } from '../../lib/api/api';
	import { setBackendUrl, type ReviewRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { banglaDigits, bodyFromForm, changesFromForm, emptyReviewForm, formFromReview, ratingOf, reviewProblemText, validateReviewForm, type ReviewForm, type ReviewFormErrors } from '../../lib/reviews/form';

	/** Add or change a patient review. It is kept by the backend, in both languages. */
	interface Props {
		backendUrl: string;
		/** The review being changed, or null for a new one. */
		id: string | null;
	}

	let { backendUrl, id }: Props = $props();
	setBackendUrl(untrack(() => backendUrl));

	const client = () => getQueryClient();
	const FLASH_KEY = 'dr-flash';
	const FIELD =
		'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-3 font-body text-[0.95rem] text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 aria-invalid:border-ink aria-invalid:ring-2 aria-invalid:ring-ink/20';
	const LABEL = 'font-body text-sm font-medium text-ink';
	const HINT = 'font-body text-xs text-muted';
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-5 py-2.5 font-body text-sm font-medium text-ink no-underline transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-50';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';
	const STEP = 'grid h-3 w-3.5 cursor-pointer place-items-center border-0 bg-transparent p-0 text-muted hover:text-ink';

	let tab = $state<'en' | 'bn'>('en');
	let form = $state<ReviewForm>(emptyReviewForm());
	let errors = $state<ReviewFormErrors>({});
	let loaded = $state<ReviewRecord | null>(null);

	const existing = createQuery(() => ({ queryKey: queryKeys.review(id ?? 'new'), queryFn: () => getReview(id!), enabled: id !== null, staleTime: 0 }), client);

	// The saved review arrives from the backend: the form takes it once.
	$effect(() => {
		const record = existing.data;
		if (!record || loaded) return;
		untrack(() => {
			loaded = record;
			form = formFromReview(record);
		});
	});

	/** The stars move one at a time, never below 1 or above 5. */
	function step(by: 1 | -1) {
		const current = ratingOf(form.rating);
		form.rating = String(Math.min(5, Math.max(1, (Number.isNaN(current) ? 5 : current) + by)));
	}

	const save = createMutation(
		() => ({
			mutationFn: async () => {
				if (id && loaded) return updateReview(id, changesFromForm(loaded, form));
				return createReview(bodyFromForm(form));
			},
		}),
		client,
	);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (save.isPending || (id && !loaded)) return;
		errors = validateReviewForm(form);
		if (Object.keys(errors).length > 0) {
			// Show the tab that holds the first problem.
			tab = errors.bodyBn && !errors.bodyEn && !errors.patientName && !errors.rating ? 'bn' : 'en';
			return;
		}
		try {
			if (!(id && loaded && Object.keys(changesFromForm(loaded, form)).length === 0)) await save.mutateAsync();
			await client().invalidateQueries({ queryKey: REVIEW_KEY });
			sessionStorage.setItem(FLASH_KEY, id ? 'Review saved.' : 'Review added.');
			window.location.assign('/dashboard/reviews');
		} catch (error) {
			const status = isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0;
			toast(id ? 'Review not saved' : 'Review not added', 'error', reviewProblemText(status, isApiError(error) ? error.message : ''));
		}
	}
</script>

{#if id && existing.isPending && !loaded}
	<p data-review-loading class="m-0 font-body text-sm text-muted">Loading the review...</p>
{:else if id && existing.isError}
	<div data-review-error role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
		<p class="m-0 font-body text-sm font-medium text-ink">{isApiError(existing.error) && existing.error.status === 404 ? 'That review no longer exists.' : reviewProblemText(isApiError(existing.error) && !existing.error.isNetworkError ? existing.error.status : 0, isApiError(existing.error) ? existing.error.message : '')}</p>
		<a href="/dashboard/reviews" class={BUTTON}>Back to the reviews</a>
	</div>
{:else}
	<div role="tablist" aria-label="Language of this content" data-language-tabs class="mb-5 inline-flex rounded-xl bg-surface p-1 shadow-[0_1px_2px_rgb(20_20_20/0.05)]">
		<button type="button" role="tab" data-language-tab="en" aria-selected={tab === 'en'} onclick={() => (tab = 'en')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', tab === 'en' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>English</button>
		<button type="button" role="tab" data-language-tab="bn" lang="bn" aria-selected={tab === 'bn'} onclick={() => (tab = 'bn')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', tab === 'bn' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>বাংলা (Bangla)</button>
	</div>

	<form data-review-form onsubmit={submit} novalidate class="flex flex-col gap-6">
		<div class="flex flex-col gap-6 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
			<div data-en-panel hidden={tab !== 'en'} class="flex flex-col gap-6">
				<label data-field data-key="quote" class="flex flex-col gap-2">
					<span class={LABEL}>Review *</span>
					<textarea data-input data-review-body bind:value={form.bodyEn} rows="4" aria-invalid={errors.bodyEn ? 'true' : undefined} class="{FIELD} resize-y"></textarea>
					{#if errors.bodyEn}<span data-error data-review-field-error="bodyEn" role="alert" class="text-sm font-medium text-ink">{errors.bodyEn}</span>{/if}
				</label>
				<label data-field data-key="name" class="flex flex-col gap-2">
					<span class={LABEL}>Patient name *</span>
					<input data-input data-review-name bind:value={form.patientName} placeholder="Michael R." autocomplete="off" aria-invalid={errors.patientName ? 'true' : undefined} class={FIELD} />
					{#if errors.patientName}<span data-error data-review-field-error="patientName" role="alert" class="text-sm font-medium text-ink">{errors.patientName}</span>{/if}
				</label>
				<label data-field data-key="role" class="flex flex-col gap-2">
					<span class={LABEL}>Label</span>
					<input data-input data-review-label bind:value={form.labelEn} placeholder="Patient" autocomplete="off" class={FIELD} />
				</label>
				<label data-field data-key="rating" class="flex flex-col gap-2">
					<span class={LABEL}>Rating (1 to 5) *</span>
					<span class="relative block">
						<input data-input data-review-rating bind:value={form.rating} inputmode="numeric" autocomplete="off" aria-invalid={errors.rating ? 'true' : undefined} class="{FIELD} pr-9" />
						<span class="absolute top-1/2 right-2.5 flex -translate-y-1/2 flex-col">
							<button type="button" data-number-step-up tabindex="-1" aria-label="Increase" onclick={() => step(1)} class={STEP}><svg viewBox="0 0 10 6" class="h-1.5 w-2.5" fill="currentColor" aria-hidden="true"><path d="M5 0 10 6H0z" /></svg></button>
							<button type="button" data-number-step-down tabindex="-1" aria-label="Decrease" onclick={() => step(-1)} class={STEP}><svg viewBox="0 0 10 6" class="h-1.5 w-2.5" fill="currentColor" aria-hidden="true"><path d="M0 0h10L5 6z" /></svg></button>
						</span>
					</span>
					{#if errors.rating}<span data-error data-review-field-error="rating" role="alert" class="text-sm font-medium text-ink">{errors.rating}</span>{/if}
				</label>
			</div>

			<div data-bn-panel hidden={tab !== 'bn'} class="flex flex-col gap-6" lang="bn">
				<p data-bangla-note class="m-0 rounded-xl bg-mist px-4 py-3 font-body text-sm text-brand" lang="en">The Bangla review is needed (the website shows it on the Bangla pages). The label is optional: left empty it says "রোগী". The rating is the same in both languages.</p>
				<label class="flex flex-col gap-2">
					<span class={LABEL}>রিভিউ *</span>
					<span class={HINT} lang="en">English: {form.bodyEn || '-'}</span>
					<textarea data-review-body-bn bind:value={form.bodyBn} rows="4" aria-invalid={errors.bodyBn ? 'true' : undefined} class="{FIELD} resize-y"></textarea>
					{#if errors.bodyBn}<span data-review-field-error="bodyBn" role="alert" lang="en" class="text-sm font-medium text-ink">{errors.bodyBn}</span>{/if}
				</label>
				<label class="flex flex-col gap-2">
					<span class={LABEL}>পরিচয়</span>
					<span class={HINT} lang="en">English: {form.labelEn || 'Patient'}</span>
					<input data-review-label-bn bind:value={form.labelBn} placeholder="রোগী" autocomplete="off" class={FIELD} />
				</label>
				<label class="flex flex-col gap-2">
					<span class={LABEL}>রেটিং (১ থেকে ৫)</span>
					<span class="relative block">
						<input data-review-rating-bn value={banglaDigits(form.rating)} oninput={(event) => (form.rating = event.currentTarget.value)} inputmode="numeric" autocomplete="off" class="{FIELD} pr-9" />
						<span class="absolute top-1/2 right-2.5 flex -translate-y-1/2 flex-col">
							<button type="button" data-number-step-up-bn tabindex="-1" aria-label="Increase" onclick={() => step(1)} class={STEP}><svg viewBox="0 0 10 6" class="h-1.5 w-2.5" fill="currentColor" aria-hidden="true"><path d="M5 0 10 6H0z" /></svg></button>
							<button type="button" data-number-step-down-bn tabindex="-1" aria-label="Decrease" onclick={() => step(-1)} class={STEP}><svg viewBox="0 0 10 6" class="h-1.5 w-2.5" fill="currentColor" aria-hidden="true"><path d="M0 0h10L5 6z" /></svg></button>
						</span>
					</span>
				</label>
			</div>
		</div>

		<div class="flex flex-wrap gap-3">
			<a href="/dashboard/reviews" data-review-cancel class={BUTTON}>Cancel</a>
			<button type="submit" data-save data-review-save disabled={save.isPending} class={PRIMARY}>{save.isPending ? 'Saving...' : id ? 'Save changes' : 'Add review'}</button>
		</div>
	</form>
{/if}
