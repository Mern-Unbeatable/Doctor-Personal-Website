<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { FEE_KEY, createFee, getFee, queryKeys, updateFee } from '../../lib/api/api';
	import { setBackendUrl, type FeeRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { bodyFromForm, changesFromForm, emptyFeeForm, feeListFilter, feeListHref, feeProblemText, formFromFee, validateFeeForm, type FeeForm, type FeeFormErrors } from '../../lib/fees/form';

	/** Add or change a consultation fee plan. It is kept by the backend, in both languages. */
	interface Props {
		backendUrl: string;
		/** The plan being changed, or null for a new one. */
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

	const returnTo = feeListHref(feeListFilter(window.location.search));
	$effect(() => {
		document.querySelectorAll<HTMLAnchorElement>('[data-back]').forEach((link) => {
			link.href = returnTo;
		});
	});

	let tab = $state<'en' | 'bn'>('en');
	let form = $state<FeeForm>(emptyFeeForm());
	let errors = $state<FeeFormErrors>({});
	let loaded = $state<FeeRecord | null>(null);

	const existing = createQuery(() => ({ queryKey: queryKeys.fee(id ?? 'new'), queryFn: () => getFee(id!), enabled: id !== null, staleTime: 0 }), client);

	// The saved plan arrives from the backend: the form takes it once.
	$effect(() => {
		const record = existing.data;
		if (!record || loaded) return;
		untrack(() => {
			loaded = record;
			form = formFromFee(record);
		});
	});

	const save = createMutation(
		() => ({
			mutationFn: async () => {
				if (id && loaded) return updateFee(id, changesFromForm(loaded, form));
				return createFee(bodyFromForm(form));
			},
		}),
		client,
	);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (save.isPending || (id && !loaded)) return;
		errors = validateFeeForm(form);
		if (Object.keys(errors).length > 0) {
			// Show the tab that holds the first problem.
			tab = errors.itemsBn && !errors.nameEn && !errors.price && !errors.itemsEn ? 'bn' : 'en';
			return;
		}
		try {
			if (!(id && loaded && Object.keys(changesFromForm(loaded, form)).length === 0)) await save.mutateAsync();
			// The backend may have moved the highlight to this plan: read the list again.
			await client().invalidateQueries({ queryKey: FEE_KEY });
			sessionStorage.setItem(FLASH_KEY, id ? 'Fee plan saved.' : 'Fee plan added.');
			window.location.assign(returnTo);
		} catch (error) {
			const status = isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0;
			toast(id ? 'Fee plan not saved' : 'Fee plan not added', 'error', feeProblemText(status, isApiError(error) ? error.message : ''));
		}
	}
</script>

{#if id && existing.isPending && !loaded}
	<p data-fee-loading class="m-0 font-body text-sm text-muted">Loading the fee plan...</p>
{:else if id && existing.isError}
	<div data-fee-error role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
		<p class="m-0 font-body text-sm font-medium text-ink">{isApiError(existing.error) && existing.error.status === 404 ? 'That fee plan no longer exists.' : feeProblemText(isApiError(existing.error) && !existing.error.isNetworkError ? existing.error.status : 0, isApiError(existing.error) ? existing.error.message : '')}</p>
		<a href={returnTo} class={BUTTON}>Back to the fees</a>
	</div>
{:else}
	<div role="tablist" aria-label="Language of this content" data-language-tabs class="mb-5 inline-flex rounded-xl bg-surface p-1 shadow-[0_1px_2px_rgb(20_20_20/0.05)]">
		<button type="button" role="tab" data-language-tab="en" aria-selected={tab === 'en'} onclick={() => (tab = 'en')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', tab === 'en' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>English</button>
		<button type="button" role="tab" data-language-tab="bn" lang="bn" aria-selected={tab === 'bn'} onclick={() => (tab = 'bn')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', tab === 'bn' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>বাংলা (Bangla)</button>
	</div>

	<form data-fee-form onsubmit={submit} novalidate class="flex flex-col gap-6">
		<div class="flex flex-col gap-6 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
			<div data-en-panel hidden={tab !== 'en'} class="flex flex-col gap-6">
				<label data-field data-key="name" class="flex flex-col gap-2">
					<span class={LABEL}>Plan name *</span>
					<input data-input data-fee-name bind:value={form.nameEn} autocomplete="off" aria-invalid={errors.nameEn ? 'true' : undefined} class={FIELD} />
					{#if errors.nameEn}<span data-error data-fee-field-error="nameEn" role="alert" class="text-sm font-medium text-ink">{errors.nameEn}</span>{/if}
				</label>
				<label data-field data-key="category" class="flex flex-col gap-2">
					<span class={LABEL}>Type *</span>
					<select data-input data-fee-type bind:value={form.type} class={FIELD}>
						<option value="offline">Offline (at the chamber)</option>
						<option value="online">Online (video)</option>
					</select>
				</label>
				<label data-field data-key="price" class="flex flex-col gap-2">
					<span class={LABEL}>Price *</span>
					<input data-input data-fee-price bind:value={form.price} inputmode="decimal" placeholder="800" autocomplete="off" aria-invalid={errors.price ? 'true' : undefined} class={FIELD} />
					<span class={HINT}>In taka, for example 800. The website adds the ৳ sign.</span>
					{#if errors.price}<span data-error data-fee-field-error="price" role="alert" class="text-sm font-medium text-ink">{errors.price}</span>{/if}
				</label>
				<label data-field data-key="description" class="flex flex-col gap-2">
					<span class={LABEL}>Short description</span>
					<input data-input data-fee-description bind:value={form.descriptionEn} placeholder="One line under the plan name (optional)" autocomplete="off" class={FIELD} />
				</label>
				<label data-field data-key="duration" class="flex flex-col gap-2">
					<span class={LABEL}>Duration</span>
					<input data-input data-fee-duration bind:value={form.durationEn} placeholder="For example 30 minutes (optional)" autocomplete="off" class={FIELD} />
				</label>
				<label data-field data-key="features" class="flex flex-col gap-2">
					<span class={LABEL}>What is included (the + list on the card) *</span>
					<textarea data-input data-fee-items bind:value={form.itemsEn} rows="5" aria-invalid={errors.itemsEn ? 'true' : undefined} class="{FIELD} resize-y"></textarea>
					<span class={HINT}>One item per line. Each line becomes one + item on this plan card on the home page.</span>
					{#if errors.itemsEn}<span data-error data-fee-field-error="itemsEn" role="alert" class="text-sm font-medium text-ink">{errors.itemsEn}</span>{/if}
				</label>
				<label data-field data-key="button" class="flex flex-col gap-2">
					<span class={LABEL}>Button text</span>
					<input data-input data-fee-button bind:value={form.buttonEn} placeholder="Book Appointment" autocomplete="off" class={FIELD} />
					<span class={HINT}>The button always opens the booking form.</span>
				</label>
				<label data-field data-key="featured" class="flex items-start gap-3">
					<input type="checkbox" data-fee-highlight bind:checked={form.highlighted} class="mt-1 size-4 accent-(--color-brand)" />
					<span class="flex flex-col gap-0.5"><span class={LABEL}>Highlight this plan</span><span class={HINT}>One plan can be highlighted in each type. The backend moves the highlight from the other plan.</span></span>
				</label>
				<label data-field data-key="active" class="flex items-start gap-3">
					<input type="checkbox" data-fee-show bind:checked={form.showOnWebsite} class="mt-1 size-4 accent-(--color-brand)" />
					<span class="flex flex-col gap-0.5"><span class={LABEL}>Show on the website</span><span class={HINT}>Turn off to hide this plan without deleting it. Only you will see it.</span></span>
				</label>
			</div>

			<div data-bn-panel hidden={tab !== 'bn'} class="flex flex-col gap-6" lang="bn">
				<p data-bangla-note class="m-0 rounded-xl bg-mist px-4 py-3 font-body text-sm text-brand" lang="en">The Bangla text is optional: left empty, the Bangla pages show the English. The price, the type, the highlight and the website switch are the same in both languages.</p>
				<label class="flex flex-col gap-2">
					<span class={LABEL}>প্যাকেজের নাম</span>
					<span class={HINT} lang="en">English: {form.nameEn || '-'}</span>
					<input data-fee-name-bn bind:value={form.nameBn} autocomplete="off" class={FIELD} />
				</label>
				<label class="flex flex-col gap-2">
					<span class={LABEL}>সংক্ষিপ্ত বিবরণ</span>
					<span class={HINT} lang="en">English: {form.descriptionEn || '-'}</span>
					<input data-fee-description-bn bind:value={form.descriptionBn} autocomplete="off" class={FIELD} />
				</label>
				<label class="flex flex-col gap-2">
					<span class={LABEL}>সময়কাল</span>
					<span class={HINT} lang="en">English: {form.durationEn || '-'}</span>
					<input data-fee-duration-bn bind:value={form.durationBn} autocomplete="off" class={FIELD} />
				</label>
				<label class="flex flex-col gap-2">
					<span class={LABEL}>যা যা থাকছে</span>
					<span class={HINT} lang="en">Each Bangla line translates the English line at the same place.</span>
					<textarea data-fee-items-bn bind:value={form.itemsBn} rows="5" aria-invalid={errors.itemsBn ? 'true' : undefined} class="{FIELD} resize-y"></textarea>
					{#if errors.itemsBn}<span data-fee-field-error="itemsBn" role="alert" lang="en" class="text-sm font-medium text-ink">{errors.itemsBn}</span>{/if}
				</label>
				<label class="flex flex-col gap-2">
					<span class={LABEL}>বাটনের লেখা</span>
					<span class={HINT} lang="en">English: {form.buttonEn || 'Book Appointment'}</span>
					<input data-fee-button-bn bind:value={form.buttonBn} placeholder="অ্যাপয়েন্টমেন্ট বুক করুন" autocomplete="off" class={FIELD} />
				</label>
			</div>
		</div>

		<div class="flex flex-wrap gap-3">
			<a href={returnTo} data-fee-cancel class={BUTTON}>Cancel</a>
			<button type="submit" data-save data-fee-save disabled={save.isPending} class={PRIMARY}>{save.isPending ? 'Saving...' : id ? 'Save changes' : 'Add fee plan'}</button>
		</div>
	</form>
{/if}
