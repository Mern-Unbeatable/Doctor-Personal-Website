<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { CASE_STUDY_KEY, createCaseStudy, getCaseStudy, queryKeys, updateCaseStudy } from '../../lib/api/api';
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

	function fileOf(event: Event): File | null {
		const input = event.currentTarget as HTMLInputElement;
		return input.files?.[0] ?? null;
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

			<label class="flex flex-col gap-2">
				<span class={LABEL}>Image{id ? '' : ' *'}</span>
				{#if loaded?.imageUrl}<img src={loaded.imageUrl} alt={form.imageAlt || form.titleEn} class="h-24 w-40 rounded-xl object-cover" />{/if}
				<input type="file" accept="image/*" onchange={(event) => (image = fileOf(event))} class="text-sm" />
				{#if tab === 'en'}<input bind:value={form.imageAlt} placeholder="Image description" class={FIELD} />{/if}
				{#if errors.image}<span role="alert" class="text-sm font-medium text-ink">{errors.image}</span>{/if}
			</label>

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
				<label class="flex flex-col gap-2">
					<span class={LABEL}>Plan image{id ? '' : ' *'}</span>
					{#if loaded?.treatmentImageUrl}<img src={loaded.treatmentImageUrl} alt={form.planImageAlt || form.planHeadingEn} class="h-24 w-40 rounded-xl object-cover" />{/if}
					<input type="file" accept="image/*" onchange={(event) => (treatmentImage = fileOf(event))} class="text-sm" />
					{#if tab === 'en'}<input bind:value={form.planImageAlt} placeholder="Image description" class={FIELD} />{/if}
					{#if errors.planImage}<span role="alert" class="text-sm font-medium text-ink">{errors.planImage}</span>{/if}
				</label>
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
