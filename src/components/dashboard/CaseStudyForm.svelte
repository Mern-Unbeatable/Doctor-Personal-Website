<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { CASE_STUDY_KEY, createCaseStudy, getCaseStudy, queryKeys, updateCaseStudy } from '../../lib/api/api';
	import { pictureProblem, resizePicture } from '../../lib/images/resize';
	import { setBackendUrl, type CaseStudyRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { bodyFromForm, caseStudyProblemText, changesFromForm, emptyCaseStudyForm, formFromCaseStudy, validateCaseStudyForm, type CaseSectionForm, type CaseStudyForm, type CaseStudyFormErrors } from '../../lib/case-studies/form';

	/** Add or change a case study, using the fields the page already shows. */
	interface Props {
		backendUrl: string;
		id: string | null;
	}

	let { backendUrl, id }: Props = $props();
	setBackendUrl(untrack(() => backendUrl));

	const client = () => getQueryClient();
	const FLASH_KEY = 'dr-flash';
	const FIELD = 'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-3 font-body text-[0.95rem] text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20';
	const LABEL = 'font-body text-sm font-medium text-ink';
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-5 py-2.5 font-body text-sm font-medium text-ink no-underline transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-50';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';

	let tab = $state<'en' | 'bn'>('en');
	let form = $state<CaseStudyForm>(emptyCaseStudyForm());
	let errors = $state<CaseStudyFormErrors>({});
	let loaded = $state<CaseStudyRecord | null>(null);
	let image = $state<File | null>(null);
	let treatmentImage = $state<File | null>(null);
	let imagePreview = $state<string | null>(null);
	let planPreview = $state<string | null>(null);
	let imageNotice = $state('');
	let planNotice = $state('');
	let preparing = $state<'main' | 'plan' | null>(null);
	let dragging = $state<'main' | 'plan' | null>(null);

	onDestroy(() => {
		if (imagePreview) URL.revokeObjectURL(imagePreview);
		if (planPreview) URL.revokeObjectURL(planPreview);
	});

	const existing = createQuery(() => ({ queryKey: queryKeys.caseStudy(id ?? 'new'), queryFn: () => getCaseStudy(id!), enabled: id !== null, staleTime: 0 }), client);

	$effect(() => {
		const record = existing.data;
		if (!record || loaded) return;
		untrack(() => {
			loaded = record;
			form = formFromCaseStudy(record);
		});
	});

	const save = createMutation(
		() => ({
			mutationFn: async () => {
				const pictures = { image, treatmentImage };
				if (id && loaded) return updateCaseStudy(id, changesFromForm(loaded, form), pictures);
				return createCaseStudy(bodyFromForm(form), pictures);
			},
		}),
		client,
	);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));
	const blank = (): CaseSectionForm => ({ headingEn: '', headingBn: '', bodyEn: '', moreEn: '', bodyBn: '', moreBn: '' });

	/** The picture is made smaller here (at most 2000 pixels wide, WebP) and only then kept to be sent with the case study. */
	async function choose(slot: 'main' | 'plan', file: File | undefined) {
		const say = (text: string) => (slot === 'main' ? (imageNotice = text) : (planNotice = text));
		if (!file) return;
		const problem = pictureProblem(file);
		if (problem) {
			say(problem === 'size' ? 'That picture is too large (12 MB at most).' : 'Please choose a JPG, PNG or WebP picture.');
			return;
		}
		preparing = slot;
		say('');
		try {
			const smaller = await resizePicture(file);
			const url = URL.createObjectURL(smaller);
			if (slot === 'main') {
				if (imagePreview) URL.revokeObjectURL(imagePreview);
				image = smaller;
				imagePreview = url;
			} else {
				if (planPreview) URL.revokeObjectURL(planPreview);
				treatmentImage = smaller;
				planPreview = url;
			}
		} catch {
			say('This picture could not be read. Please choose another one.');
		} finally {
			preparing = null;
		}
	}

	function drop(slot: 'main' | 'plan', event: DragEvent) {
		event.preventDefault();
		dragging = null;
		void choose(slot, event.dataTransfer?.files?.[0]);
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (save.isPending || (id && !loaded)) return;
		errors = validateCaseStudyForm(form, { image, treatmentImage }, id !== null && !!loaded?.imageUrl && !!loaded?.treatmentImageUrl);
		if (Object.keys(errors).length > 0) {
			tab = 'en';
			return;
		}
		try {
			const unchanged = id && loaded && Object.keys(changesFromForm(loaded, form)).length === 0 && !image && !treatmentImage;
			if (!unchanged) await save.mutateAsync();
			await client().invalidateQueries({ queryKey: CASE_STUDY_KEY });
			sessionStorage.setItem(FLASH_KEY, id ? 'Case study saved.' : 'Case study added.');
			window.location.assign('/dashboard/case-studies');
		} catch (error) {
			const status = isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0;
			toast(id ? 'Case study not saved' : 'Case study not added', 'error', caseStudyProblemText(status, isApiError(error) ? error.message : ''));
		}
	}
</script>

{#snippet pictureCard(slot: 'main' | 'plan', label: string, savedUrl: string | null, preview: string | null, notice: string, error: string | undefined)}
	{@const shown = preview ?? savedUrl}
	<div class="flex flex-col gap-1.5" data-case-photo={slot}>
		<span class={LABEL}>{label}{shown ? '' : ' *'}</span>
		<div
			data-image-card
			data-dragging={dragging === slot ? '' : undefined}
			role="group"
			aria-label={label}
			class="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-card-border/60 bg-surface p-3 transition data-dragging:border-brand data-dragging:bg-mist-light/40"
			ondragover={(event) => {
				if (!event.dataTransfer?.types.includes('Files')) return;
				event.preventDefault();
				dragging = slot;
			}}
			ondragleave={(event) => {
				if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) dragging = null;
			}}
			ondrop={(event) => drop(slot, event)}
		>
			<div class="relative grid aspect-4/3 w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-mist/40 sm:w-36">
				{#if shown}
					<img src={shown} alt="" class="size-full object-cover" />
				{:else}
					<span class="flex flex-col items-center gap-1.5 text-muted">
						<svg viewBox="0 0 24 24" class="size-7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21" /></svg>
						<span class="hidden text-xs sm:inline">No picture yet</span>
					</span>
				{/if}
			</div>
			<div class="flex min-w-0 flex-1 basis-40 flex-col gap-1">
				<p class="m-0 text-sm font-medium text-ink">{shown ? 'Picture added' : 'Add a picture'}</p>
				<p class="m-0 text-xs leading-relaxed text-muted">JPG, PNG or WebP. You can also drop a photo here. It is resized automatically.</p>
				{#if preparing === slot}<span class="text-xs font-medium text-brand" role="status">Preparing the picture...</span>{/if}
			</div>
			<label class={['inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition sm:w-auto', shown ? 'border border-card-border bg-transparent text-brand hover:bg-mist/60' : 'border border-brand bg-brand text-surface hover:bg-feature']}>
				<svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" /></svg>
				{shown ? 'Change photo' : 'Upload photo'}
				<input type="file" accept="image/jpeg,image/png,image/webp" aria-label={label} class="sr-only" onchange={(event) => { const input = event.currentTarget as HTMLInputElement; void choose(slot, input.files?.[0]); input.value = ''; }} />
			</label>
		</div>
		{#if notice}<span role="alert" class="text-sm font-medium text-ink">{notice}</span>{/if}
		{#if error}<span role="alert" class="text-sm font-medium text-ink">{error}</span>{/if}
	</div>
{/snippet}

{#snippet sectionFields(section: CaseSectionForm, index: number, list: 'sections' | 'closing')}
	<div class="flex flex-col gap-4 rounded-2xl border border-card-border/40 p-4" data-case-section>
		<div class="flex items-center justify-between gap-3">
			<p class="m-0 text-sm font-medium text-ink">{list === 'sections' ? 'Section' : 'Closing section'} {index + 1}</p>
			<button type="button" class={BUTTON} onclick={() => (form[list] = form[list].filter((_, at) => at !== index))}>Remove</button>
		</div>
		{#if tab === 'en'}
			<label class="flex flex-col gap-2"><span class={LABEL}>Heading *</span><input bind:value={section.headingEn} class={FIELD} /></label>
			<label class="flex flex-col gap-2"><span class={LABEL}>Text *</span><textarea bind:value={section.bodyEn} rows="4" class="{FIELD} resize-y"></textarea></label>
			<label class="flex flex-col gap-2"><span class={LABEL}>More</span><textarea bind:value={section.moreEn} rows="3" class="{FIELD} resize-y"></textarea></label>
		{:else}
			<label class="flex flex-col gap-2"><span class={LABEL}>শিরোনাম</span><span class="text-xs text-muted" lang="en">English: {section.headingEn || '-'}</span><input bind:value={section.headingBn} class={FIELD} /></label>
			<label class="flex flex-col gap-2"><span class={LABEL}>লেখা</span><textarea bind:value={section.bodyBn} rows="4" class="{FIELD} resize-y"></textarea></label>
			<label class="flex flex-col gap-2"><span class={LABEL}>আরও</span><textarea bind:value={section.moreBn} rows="3" class="{FIELD} resize-y"></textarea></label>
		{/if}
	</div>
{/snippet}

{#if id && existing.isPending && !loaded}
	<p class="m-0 text-sm text-muted">Loading the case study...</p>
{:else if id && existing.isError}
	<div role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
		<p class="m-0 text-sm font-medium text-ink">{isApiError(existing.error) && existing.error.status === 404 ? 'That case study no longer exists.' : caseStudyProblemText(isApiError(existing.error) && !existing.error.isNetworkError ? existing.error.status : 0, isApiError(existing.error) ? existing.error.message : '')}</p>
		<a href="/dashboard/case-studies" class={BUTTON}>Back to case studies</a>
	</div>
{:else}
	<div role="tablist" aria-label="Language of this content" class="mb-5 inline-flex rounded-xl bg-surface p-1">
		<button type="button" role="tab" aria-selected={tab === 'en'} onclick={() => (tab = 'en')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm', tab === 'en' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink']}>English</button>
		<button type="button" role="tab" lang="bn" aria-selected={tab === 'bn'} onclick={() => (tab = 'bn')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm', tab === 'bn' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink']}>বাংলা (Bangla)</button>
	</div>

	<form data-case-form onsubmit={submit} novalidate class="flex flex-col gap-6">
		<div class="flex flex-col gap-6 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
			{#if tab === 'en'}
				<label class="flex flex-col gap-2"><span class={LABEL}>Title *</span><input bind:value={form.titleEn} class={FIELD} />{#if errors.titleEn}<span role="alert" class="text-sm font-medium text-ink">{errors.titleEn}</span>{/if}</label>
			{:else}
				<label class="flex flex-col gap-2"><span class={LABEL}>শিরোনাম</span><span class="text-xs text-muted" lang="en">English: {form.titleEn || '-'}</span><input bind:value={form.titleBn} class={FIELD} /></label>
			{/if}

			{@render pictureCard('main', 'Image', loaded?.imageUrl ?? null, imagePreview, imageNotice, errors.image)}

			<div class="flex flex-col gap-4">
				{#each form.sections as section, index (index)}
					{@render sectionFields(section, index, 'sections')}
				{/each}
				{#if errors.sections}<span role="alert" class="text-sm font-medium text-ink">{errors.sections}</span>{/if}
				<button type="button" class={BUTTON} onclick={() => (form.sections = [...form.sections, blank()])}>Add section</button>
			</div>

			<div class="flex flex-col gap-4 rounded-2xl border border-card-border/40 p-4">
				<p class="m-0 text-sm font-medium text-ink">Treatment plan</p>
				{#if tab === 'en'}
					<label class="flex flex-col gap-2"><span class={LABEL}>Heading *</span><input bind:value={form.planHeadingEn} class={FIELD} />{#if errors.planHeadingEn}<span role="alert" class="text-sm font-medium text-ink">{errors.planHeadingEn}</span>{/if}</label>
					<label class="flex flex-col gap-2"><span class={LABEL}>Lead-in sentence</span><textarea bind:value={form.planLeadEn} rows="3" class="{FIELD} resize-y"></textarea></label>
					<label class="flex flex-col gap-2"><span class={LABEL}>Plan items</span><textarea bind:value={form.planItemsEn} rows="4" placeholder="One item per line." class="{FIELD} resize-y"></textarea></label>
				{:else}
					<label class="flex flex-col gap-2"><span class={LABEL}>শিরোনাম</span><input bind:value={form.planHeadingBn} class={FIELD} /></label>
					<label class="flex flex-col gap-2"><span class={LABEL}>ভূমিকা</span><textarea bind:value={form.planLeadBn} rows="3" class="{FIELD} resize-y"></textarea></label>
					<label class="flex flex-col gap-2"><span class={LABEL}>পরিকল্পনার পয়েন্ট</span><textarea bind:value={form.planItemsBn} rows="4" class="{FIELD} resize-y"></textarea></label>
				{/if}
				{@render pictureCard('plan', 'Image', loaded?.treatmentImageUrl ?? null, planPreview, planNotice, errors.planImage)}
			</div>

			<div class="flex flex-col gap-4">
				{#each form.closing as section, index (index)}
					{@render sectionFields(section, index, 'closing')}
				{/each}
				<button type="button" class={BUTTON} onclick={() => (form.closing = [...form.closing, blank()])}>Add closing section</button>
			</div>
		</div>
		<div class="flex flex-wrap gap-3">
			<a href="/dashboard/case-studies" class={BUTTON}>Cancel</a>
			<button type="submit" disabled={save.isPending} class={PRIMARY}>{save.isPending ? 'Saving...' : id ? 'Save' : 'Add case study'}</button>
		</div>
	</form>
{/if}
