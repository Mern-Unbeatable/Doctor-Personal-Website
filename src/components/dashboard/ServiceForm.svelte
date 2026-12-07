<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { SERVICE_KEY, createService, getService, queryKeys, updateService } from '../../lib/api/api';
	import { setBackendUrl, type ServicePictures, type ServiceRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { pictureProblem, resizePicture } from '../../lib/images/resize';
	import { bodyFromForm, changesFromForm, emptyServiceForm, formFromService, hasPictures, serviceProblemText, validateServiceForm, type ServiceForm, type ServiceFormErrors } from '../../lib/services-page/form';

	/** Add or change a service. The text (in both languages) and the three pictures are kept by the backend. */
	interface Props {
		backendUrl: string;
		/** The service being changed, or null for a new one. */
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

	type Slot = 'image' | 'audienceImage' | 'whyImage';
	const SLOTS: { key: Slot; label: string; hint: string; recordUrl: (record: ServiceRecord) => string | null }[] = [
		{ key: 'image', label: 'Main picture *', hint: 'Shown on the service card and at the top of its page.', recordUrl: (record) => record.imageUrl },
		{ key: 'audienceImage', label: 'Picture beside "Who this service is for" *', hint: 'Shown next to the list of who the service is for.', recordUrl: (record) => record.audienceImageUrl },
		{ key: 'whyImage', label: 'Picture beside "Why choose" *', hint: 'Shown next to the reasons to choose this service.', recordUrl: (record) => record.whyImageUrl },
	];

	let tab = $state<'en' | 'bn'>('en');
	let form = $state<ServiceForm>(emptyServiceForm());
	let errors = $state<ServiceFormErrors>({});
	let loaded = $state<ServiceRecord | null>(null);
	let pictures = $state<Record<Slot, File | null>>({ image: null, audienceImage: null, whyImage: null });
	let previews = $state<Record<Slot, string | null>>({ image: null, audienceImage: null, whyImage: null });
	let notice = $state('');
	const inputs: Partial<Record<Slot, HTMLInputElement>> = {};

	const existing = createQuery(() => ({ queryKey: queryKeys.service(id ?? 'new'), queryFn: () => getService(id!), enabled: id !== null, staleTime: 0 }), client);

	// The saved service arrives from the backend: the form takes it once.
	$effect(() => {
		const record = existing.data;
		if (!record || loaded) return;
		untrack(() => {
			loaded = record;
			form = formFromService(record);
		});
	});

	onDestroy(() => {
		for (const url of Object.values(previews)) if (url) URL.revokeObjectURL(url);
	});

	const shown = (slot: Slot): string | null => previews[slot] ?? (loaded ? SLOTS.find((item) => item.key === slot)!.recordUrl(loaded) : null);

	/** A picture is made smaller here (at most 2000 pixels wide, WebP) and only then kept to be sent to the backend. */
	async function choose(slot: Slot, file: File | undefined) {
		if (!file) return;
		const problem = pictureProblem(file);
		if (problem) {
			notice = problem === 'size' ? 'That picture is too large (12 MB at most).' : 'Please choose a JPG, PNG or WebP picture.';
			return;
		}
		try {
			const smaller = await resizePicture(file);
			notice = '';
			if (previews[slot]) URL.revokeObjectURL(previews[slot]!);
			pictures[slot] = smaller;
			previews[slot] = URL.createObjectURL(smaller);
		} catch {
			notice = 'This picture could not be read. Please choose another one.';
		}
	}

	const chosen = (): ServicePictures => ({ image: pictures.image, audienceImage: pictures.audienceImage, whyImage: pictures.whyImage });

	const save = createMutation(
		() => ({
			mutationFn: async () => {
				if (id && loaded) return updateService(id, changesFromForm(loaded, form), chosen());
				return createService(bodyFromForm(form), chosen());
			},
		}),
		client,
	);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (save.isPending || (id && !loaded)) return;
		errors = validateServiceForm(form, { creating: id === null, has: { image: !!pictures.image, audienceImage: !!pictures.audienceImage, whyImage: !!pictures.whyImage } });
		if (Object.keys(errors).length > 0) {
			// Show the tab that holds the first problem.
			tab = (errors.includedBn || errors.audienceBn || errors.whyBn) && !errors.nameEn && !errors.introEn && !errors.includedEn && !errors.approachEn && !errors.whyHeadingEn && !errors.pictures ? 'bn' : 'en';
			return;
		}
		try {
			if (!(id && loaded && Object.keys(changesFromForm(loaded, form)).length === 0 && !hasPictures(chosen()))) await save.mutateAsync();
			await client().invalidateQueries({ queryKey: SERVICE_KEY });
			sessionStorage.setItem(FLASH_KEY, id ? 'Service saved.' : 'Service added.');
			window.location.assign('/dashboard/services');
		} catch (error) {
			const status = isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0;
			toast(id ? 'Service not saved' : 'Service not added', 'error', serviceProblemText(status, isApiError(error) ? error.message : ''));
		}
	}
</script>

{#snippet text(label: string, hint: string | null, name: string, key: keyof ServiceForm, error?: string, rows = 0, placeholder = '')}
	<label data-field data-key={name} class="flex flex-col gap-2">
		<span class={LABEL}>{label}</span>
		{#if rows > 0}
			<textarea data-input data-service-field={name} bind:value={form[key]} {rows} {placeholder} aria-invalid={error ? 'true' : undefined} class="{FIELD} resize-y"></textarea>
		{:else}
			<input data-input data-service-field={name} bind:value={form[key]} {placeholder} autocomplete="off" aria-invalid={error ? 'true' : undefined} class={FIELD} />
		{/if}
		{#if hint}<span class={HINT}>{hint}</span>{/if}
		{#if error}<span data-error data-service-field-error={name} role="alert" class="text-sm font-medium text-ink">{error}</span>{/if}
	</label>
{/snippet}

{#snippet picture(slot: Slot, label: string, hint: string)}
	<div data-field data-key={slot} class="flex flex-col gap-2">
		<span class={LABEL}>{label}</span>
		<div class="flex flex-wrap items-center gap-4 rounded-2xl border border-card-border/50 p-3">
			<div class="grid h-24 w-36 shrink-0 place-items-center overflow-hidden rounded-xl bg-mist text-xs text-muted">
				{#if shown(slot)}<img data-service-photo={slot} src={shown(slot)} alt="" class="size-full object-cover" />{:else}No picture yet{/if}
			</div>
			<div class="flex min-w-0 flex-1 flex-col gap-1">
				<span class="font-body text-sm font-medium text-ink">{shown(slot) ? 'Change the picture' : 'Add a picture'}</span>
				<span class={HINT}>{hint} JPG, PNG or WebP.</span>
				{#if pictures[slot]}<span data-service-photo-name={slot} class={HINT}>{pictures[slot]?.name}</span>{/if}
			</div>
			<input bind:this={inputs[slot]} type="file" aria-label={label} data-image-file data-service-file={slot} accept="image/jpeg,image/png,image/webp" class="sr-only" tabindex="-1" onchange={(event) => choose(slot, event.currentTarget.files?.[0])} />
			<button type="button" data-service-upload={slot} onclick={() => inputs[slot]?.click()} class={PRIMARY}>Upload picture</button>
		</div>
	</div>
{/snippet}

{#if id && existing.isPending && !loaded}
	<p data-service-loading class="m-0 font-body text-sm text-muted">Loading the service...</p>
{:else if id && existing.isError}
	<div data-service-error role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
		<p class="m-0 font-body text-sm font-medium text-ink">{isApiError(existing.error) && existing.error.status === 404 ? 'That service no longer exists.' : serviceProblemText(isApiError(existing.error) && !existing.error.isNetworkError ? existing.error.status : 0, isApiError(existing.error) ? existing.error.message : '')}</p>
		<a href="/dashboard/services" class={BUTTON}>Back to the services</a>
	</div>
{:else}
	<div role="tablist" aria-label="Language of this content" data-language-tabs class="mb-5 inline-flex rounded-xl bg-surface p-1 shadow-[0_1px_2px_rgb(20_20_20/0.05)]">
		<button type="button" role="tab" data-language-tab="en" aria-selected={tab === 'en'} onclick={() => (tab = 'en')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', tab === 'en' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>English</button>
		<button type="button" role="tab" data-language-tab="bn" lang="bn" aria-selected={tab === 'bn'} onclick={() => (tab = 'bn')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', tab === 'bn' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>বাংলা (Bangla)</button>
	</div>

	<form data-service-form onsubmit={submit} novalidate class="flex flex-col gap-6">
		<div class="flex flex-col gap-6 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
			<div data-en-panel hidden={tab !== 'en'} class="flex flex-col gap-6">
				{@render text('Service name *', null, 'name', 'nameEn', errors.nameEn)}
				{@render picture('image', SLOTS[0]!.label, SLOTS[0]!.hint)}
				{@render text('Introduction *', 'Press Enter twice for a new paragraph.', 'introduction', 'introEn', errors.introEn, 6)}
				{@render text('What this service includes *', 'One item per line.', 'includes', 'includedEn', errors.includedEn, 5)}
				{@render text('Who this service is for', 'One item per line.', 'audience', 'audienceEn', undefined, 5)}
				{@render picture('audienceImage', SLOTS[1]!.label, SLOTS[1]!.hint)}
				{@render text('Consultation approach *', 'Press Enter twice for a new paragraph. The first paragraph comes first on the page, the rest follow it.', 'approach', 'approachEn', errors.approachEn, 6)}
				{@render text('Why choose this service: heading *', null, 'whyHeading', 'whyHeadingEn', errors.whyHeadingEn)}
				{@render text('Why choose this service: list', 'One item per line.', 'why', 'whyEn', undefined, 5)}
				{@render picture('whyImage', SLOTS[2]!.label, SLOTS[2]!.hint)}
				{#if errors.pictures}<span data-error data-service-field-error="pictures" role="alert" class="text-sm font-medium text-ink">{errors.pictures}</span>{/if}
				{#if notice}<span data-service-notice role="alert" class="text-sm font-medium text-ink">{notice}</span>{/if}
			</div>

			<div data-bn-panel hidden={tab !== 'bn'} class="flex flex-col gap-6" lang="bn">
				<p data-bangla-note class="m-0 rounded-xl bg-mist px-4 py-3 font-body text-sm text-brand" lang="en">The Bangla text is optional: anything left empty is shown in English on the Bangla pages. Each Bangla line in a list translates the English line at the same place. The pictures are the same in both languages.</p>
				<label class="flex flex-col gap-2"><span class={LABEL}>সেবার নাম</span><span class={HINT} lang="en">English: {form.nameEn || '-'}</span><input data-service-field="nameBn" bind:value={form.nameBn} autocomplete="off" class={FIELD} /></label>
				<label class="flex flex-col gap-2"><span class={LABEL}>ভূমিকা</span><textarea data-service-field="introBn" bind:value={form.introBn} rows="6" class="{FIELD} resize-y"></textarea></label>
				<label class="flex flex-col gap-2"><span class={LABEL}>এই সেবায় যা যা থাকছে</span><textarea data-service-field="includedBn" bind:value={form.includedBn} rows="5" aria-invalid={errors.includedBn ? 'true' : undefined} class="{FIELD} resize-y"></textarea>{#if errors.includedBn}<span data-service-field-error="includedBn" role="alert" lang="en" class="text-sm font-medium text-ink">{errors.includedBn}</span>{/if}</label>
				<label class="flex flex-col gap-2"><span class={LABEL}>এই সেবা কাদের জন্য</span><textarea data-service-field="audienceBn" bind:value={form.audienceBn} rows="5" aria-invalid={errors.audienceBn ? 'true' : undefined} class="{FIELD} resize-y"></textarea>{#if errors.audienceBn}<span data-service-field-error="audienceBn" role="alert" lang="en" class="text-sm font-medium text-ink">{errors.audienceBn}</span>{/if}</label>
				<label class="flex flex-col gap-2"><span class={LABEL}>পরামর্শের পদ্ধতি</span><textarea data-service-field="approachBn" bind:value={form.approachBn} rows="6" class="{FIELD} resize-y"></textarea></label>
				<label class="flex flex-col gap-2"><span class={LABEL}>কেন এই সেবা বেছে নেবেন: শিরোনাম</span><span class={HINT} lang="en">English: {form.whyHeadingEn || '-'}</span><input data-service-field="whyHeadingBn" bind:value={form.whyHeadingBn} autocomplete="off" class={FIELD} /></label>
				<label class="flex flex-col gap-2"><span class={LABEL}>কেন এই সেবা বেছে নেবেন: তালিকা</span><textarea data-service-field="whyBn" bind:value={form.whyBn} rows="5" aria-invalid={errors.whyBn ? 'true' : undefined} class="{FIELD} resize-y"></textarea>{#if errors.whyBn}<span data-service-field-error="whyBn" role="alert" lang="en" class="text-sm font-medium text-ink">{errors.whyBn}</span>{/if}</label>
			</div>
		</div>

		<div class="flex flex-wrap gap-3">
			<a href="/dashboard/services" data-service-cancel class={BUTTON}>Cancel</a>
			<button type="submit" data-save data-service-save disabled={save.isPending} class={PRIMARY}>{save.isPending ? 'Saving...' : id ? 'Save changes' : 'Add service'}</button>
		</div>
	</form>
{/if}
