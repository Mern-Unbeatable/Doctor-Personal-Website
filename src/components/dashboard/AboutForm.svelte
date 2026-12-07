<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { ABOUT_KEY, createAboutPage, getAboutPage, updateAboutPage } from '../../lib/api/api';
	import { setBackendUrl, type AboutPictures, type AboutRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { ABOUT_SECTIONS, REQUIRED_PICTURES, SECTION_KEYS, SECTION_PICTURE, aboutProblemText, changesFor, emptyAboutForm, emptyCard, formFromAbout, fullText, validateAbout, type AboutErrors, type AboutForm, type AboutSection } from '../../lib/about/form';
	import { pictureProblem, resizePicture } from '../../lib/images/resize';
	import { WHY_CHOOSE_ICON_LIST } from '../../lib/why-choose/content';

	/** The About page, kept by the backend (text in English and Bangla, and four pictures). One part is saved at a time. */
	interface Props {
		backendUrl: string;
		/** True when the person may look but not save (a compounder without permission). */
		readOnly?: boolean;
	}

	let { backendUrl, readOnly = false }: Props = $props();
	setBackendUrl(untrack(() => backendUrl));

	const client = () => getQueryClient();
	const FIELD =
		'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-3 font-body text-[0.95rem] text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 aria-invalid:border-ink aria-invalid:ring-2 aria-invalid:ring-ink/20 disabled:opacity-60';
	const LABEL = 'font-body text-sm font-medium text-ink';
	const HINT = 'font-body text-xs text-muted';
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-4 py-2 font-body text-sm font-medium text-ink transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-50';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';
	const PICTURE_LABEL: Record<string, string> = { image: 'Picture at the top', educationImage: 'Picture beside the qualifications', expertiseImage: 'Picture beside the areas of expertise', onlineImage: 'Picture on the online card (optional)' };

	let language = $state<'en' | 'bn'>('en');
	let section = $state<AboutSection>('hero');
	let form = $state<AboutForm>(emptyAboutForm());
	let errors = $state<AboutErrors>({});
	let loaded = $state(false);
	/** The saved page; null until the first save (then every part and the pictures are asked for at once). */
	let saved = $state<AboutRecord | null>(null);
	let pictures = $state<Record<keyof AboutPictures, File | null>>({ image: null, educationImage: null, expertiseImage: null, onlineImage: null });
	let previews = $state<Record<keyof AboutPictures, string | null>>({ image: null, educationImage: null, expertiseImage: null, onlineImage: null });
	let removeOnline = $state(false);
	let notice = $state('');
	const inputs: Partial<Record<keyof AboutPictures, HTMLInputElement>> = {};

	const query = createQuery(() => ({ queryKey: ABOUT_KEY, queryFn: getAboutPage, staleTime: 0 }), client);

	$effect(() => {
		if (!query.isSuccess || loaded) return;
		const record = query.data;
		untrack(() => {
			loaded = true;
			saved = record;
			if (record) form = formFromAbout(record);
		});
	});

	onDestroy(() => {
		for (const url of Object.values(previews)) if (url) URL.revokeObjectURL(url);
	});

	const first = $derived(saved === null);
	const shown = (part: AboutSection) => first || section === part;
	const savedUrl = (slot: keyof AboutPictures): string | null =>
		!saved ? null : slot === 'image' ? saved.imageUrl : slot === 'educationImage' ? saved.educationImageUrl : slot === 'expertiseImage' ? saved.expertiseImageUrl : saved.onlineImageUrl;
	const pictureOf = (slot: keyof AboutPictures): string | null => previews[slot] ?? (slot === 'onlineImage' && removeOnline ? null : savedUrl(slot));
	const iconOptions = (icon: string) => (WHY_CHOOSE_ICON_LIST.some((item) => item.value === icon) ? WHY_CHOOSE_ICON_LIST : [{ value: icon, label: icon }, ...WHY_CHOOSE_ICON_LIST]);

	/** A picture is made smaller here (at most 2000 pixels wide, WebP) and only then kept to be sent to the backend. */
	async function choose(slot: keyof AboutPictures, file: File | undefined) {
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
			if (slot === 'onlineImage') removeOnline = false;
		} catch {
			notice = 'This picture could not be read. Please choose another one.';
		}
	}

	const chosen = (): AboutPictures => ({ image: pictures.image, educationImage: pictures.educationImage, expertiseImage: pictures.expertiseImage, onlineImage: pictures.onlineImage });
	const sectionPictures = (part: AboutSection): AboutPictures => {
		const slot = SECTION_PICTURE[part];
		return slot ? { [slot]: pictures[slot] } : {};
	};

	const save = createMutation(
		() => ({
			mutationFn: async () => {
				if (!saved) return createAboutPage(fullText(form), chosen());
				return updateAboutPage(changesFor(section, saved, form), sectionPictures(section), section === 'chambers' && removeOnline);
			},
		}),
		client,
	);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (save.isPending || readOnly || !loaded) return;
		const parts = first ? SECTION_KEYS : [section];
		errors = Object.assign({}, ...parts.map((part) => validateAbout(part, form)));
		if (first && REQUIRED_PICTURES.some((slot) => !pictures[slot])) errors.pictures = 'Add the three pictures: the top, the qualifications and the areas of expertise.';
		if (Object.keys(errors).length > 0) {
			section = SECTION_KEYS.find((part) => Object.keys(validateAbout(part, form)).length > 0) ?? section;
			return;
		}
		try {
			const record = await save.mutateAsync();
			saved = record;
			form = formFromAbout(record);
			for (const slot of Object.keys(pictures) as (keyof AboutPictures)[]) {
				if (previews[slot]) URL.revokeObjectURL(previews[slot]!);
				pictures[slot] = null;
				previews[slot] = null;
			}
			removeOnline = false;
			await client().invalidateQueries({ queryKey: ABOUT_KEY });
			toast('About page saved', 'success');
		} catch (error) {
			toast('About page not saved', 'error', aboutProblemText(isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0, isApiError(error) ? error.message : ''));
		}
	}
</script>

{#snippet one(label: string, en: keyof AboutForm, bn: keyof AboutForm, error?: string, rows = 0, hint = '')}
	<label data-field data-key={String(en)} class="flex flex-col gap-2" lang={language === 'bn' ? 'bn' : undefined}>
		<span class={LABEL} lang="en">{label}{language === 'bn' ? ' (Bangla)' : ''}</span>
		{#if language === 'bn'}<span class={HINT} lang="en">English: {String(form[en]).replace(/\n/g, ' | ') || '-'}</span>{/if}
		{#if rows > 0}
			<textarea data-about-field={language === 'bn' ? String(bn) : String(en)} bind:value={form[language === 'bn' ? bn : en] as string} {rows} disabled={readOnly} aria-invalid={error ? 'true' : undefined} class="{FIELD} resize-y"></textarea>
		{:else}
			<input data-about-field={language === 'bn' ? String(bn) : String(en)} bind:value={form[language === 'bn' ? bn : en] as string} disabled={readOnly} autocomplete="off" aria-invalid={error ? 'true' : undefined} class={FIELD} />
		{/if}
		{#if hint && language === 'en'}<span class={HINT}>{hint}</span>{/if}
		{#if error}<span data-about-field-error={String(en)} role="alert" lang="en" class="text-sm font-medium text-ink">{error}</span>{/if}
	</label>
{/snippet}

{#snippet picture(slot: keyof AboutPictures)}
	{#if language === 'en'}
		<div data-field data-key={slot} class="flex flex-col gap-2">
			<span class={LABEL}>{PICTURE_LABEL[slot]}{REQUIRED_PICTURES.includes(slot) ? ' *' : ''}</span>
			<div class="flex flex-wrap items-center gap-4 rounded-2xl border border-card-border/50 p-3">
				<div class="grid h-24 w-36 shrink-0 place-items-center overflow-hidden rounded-xl bg-mist text-xs text-muted">
					{#if pictureOf(slot)}<img data-about-photo={slot} src={pictureOf(slot)} alt="" class="size-full object-cover" />{:else}No picture yet{/if}
				</div>
				<div class="flex min-w-0 flex-1 flex-col gap-1">
					<span class="font-body text-sm font-medium text-ink">{pictureOf(slot) ? 'Change the picture' : 'Add a picture'}</span>
					<span class={HINT}>JPG, PNG or WebP.</span>
					{#if pictures[slot]}<span data-about-photo-name={slot} class={HINT}>{pictures[slot]?.name}</span>{/if}
				</div>
				{#if !readOnly}
					<input bind:this={inputs[slot]} type="file" aria-label={PICTURE_LABEL[slot]} data-image-file data-about-file={slot} accept="image/jpeg,image/png,image/webp" class="sr-only" tabindex="-1" onchange={(event) => choose(slot, event.currentTarget.files?.[0])} />
					<button type="button" data-about-upload={slot} onclick={() => inputs[slot]?.click()} class={PRIMARY}>Upload picture</button>
					{#if slot === 'onlineImage' && saved?.onlineImageUrl && !previews.onlineImage && !removeOnline}<button type="button" data-about-remove-picture onclick={() => (removeOnline = true)} class={BUTTON}>Remove picture</button>{/if}
				{/if}
			</div>
		</div>
	{/if}
{/snippet}

{#if query.isPending}
	<p data-about-loading class="m-0 font-body text-sm text-muted">Loading the About page...</p>
{:else if query.isError}
	<div data-about-error role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
		<p class="m-0 font-body text-sm font-medium text-ink">{aboutProblemText(isApiError(query.error) && !query.error.isNetworkError ? query.error.status : 0, isApiError(query.error) ? query.error.message : '')}</p>
		<button type="button" class={BUTTON} onclick={() => query.refetch()}>Try again</button>
	</div>
{:else}
	<div class="flex flex-col gap-4">
		{#if first}
			<p data-about-first class="m-0 rounded-2xl bg-mist px-5 py-4 font-body text-sm text-brand">The About page is not saved yet. Fill in every part below and add the three pictures, then save once; after that you can change each part on its own.</p>
		{:else}
			<div role="tablist" aria-label="About page section" data-about-tabs class="flex flex-wrap gap-2">
				{#each ABOUT_SECTIONS as part (part.key)}
					<button type="button" role="tab" data-about-tab={part.key} aria-selected={section === part.key} onclick={() => (section = part.key)} class={['cursor-pointer rounded-lg border px-4 py-2 text-sm transition', section === part.key ? 'border-brand bg-brand font-medium text-surface' : 'border-card-border bg-transparent text-ink hover:bg-mist/60']}>{part.label}</button>
				{/each}
			</div>
		{/if}

		<div role="tablist" aria-label="Language of this content" data-language-tabs class="inline-flex w-fit rounded-xl bg-surface p-1 shadow-[0_1px_2px_rgb(20_20_20/0.05)]">
			<button type="button" role="tab" data-language-tab="en" aria-selected={language === 'en'} onclick={() => (language = 'en')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', language === 'en' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>English</button>
			<button type="button" role="tab" data-language-tab="bn" lang="bn" aria-selected={language === 'bn'} onclick={() => (language = 'bn')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', language === 'bn' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>বাংলা (Bangla)</button>
		</div>

		{#if language === 'bn'}
			<p data-bangla-note class="m-0 rounded-xl bg-mist px-4 py-3 font-body text-sm text-brand">Write the Bangla version of each text. The pictures and the icons follow the English tab. Anything you leave empty appears in English on the Bangla website.</p>
		{/if}

		<form data-about-form onsubmit={submit} novalidate class="flex flex-col gap-6">
			{#if shown('hero')}
				<section data-about-part="hero" class="flex flex-col gap-5 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
					<h2 class="m-0 font-display text-lg font-semibold text-ink">Top of the page</h2>
					{@render one('Page title *', 'titleEn', 'titleBn', errors.titleEn)}
					{@render one('Introduction *', 'introEn', 'introBn', errors.introEn, 7, 'Press Enter twice for a new paragraph. The first paragraph is the lead; the rest follow under the picture.')}
					{@render picture('image')}
				</section>
			{/if}
			{#if shown('education')}
				<section data-about-part="education" class="flex flex-col gap-5 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
					<h2 class="m-0 font-display text-lg font-semibold text-ink">Education and credentials</h2>
					{@render one('Heading *', 'educationHeadingEn', 'educationHeadingBn', errors.educationHeadingEn)}
					{@render one('Introduction *', 'educationIntroEn', 'educationIntroBn', errors.educationIntroEn, 3)}
					{@render one('List of qualifications *', 'educationItemsEn', 'educationItemsBn', errors.educationItemsEn ?? errors.educationItemsBn, 5, 'One item per line.')}
					{@render picture('educationImage')}
				</section>
			{/if}
			{#if shown('expertise')}
				<section data-about-part="expertise" class="flex flex-col gap-5 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
					<h2 class="m-0 font-display text-lg font-semibold text-ink">Areas of expertise</h2>
					{@render one('Heading *', 'expertiseHeadingEn', 'expertiseHeadingBn', errors.expertiseHeadingEn)}
					{@render one('Introduction *', 'expertiseIntroEn', 'expertiseIntroBn', errors.expertiseIntroEn, 3)}
					{@render one('List of areas *', 'expertiseItemsEn', 'expertiseItemsBn', errors.expertiseItemsEn ?? errors.expertiseItemsBn, 5, 'One item per line.')}
					{@render picture('expertiseImage')}
				</section>
			{/if}
			{#if shown('whyChoose')}
				<section data-about-part="whyChoose" class="flex flex-col gap-5 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
					<h2 class="m-0 font-display text-lg font-semibold text-ink">Why choose me</h2>
					{@render one('Heading *', 'whyHeadingEn', 'whyHeadingBn', errors.whyHeadingEn)}
					<div class="flex flex-col gap-3">
						<span class={LABEL}>Cards *</span>
						{#each form.cards as card, index (index)}
							<div data-about-card class="flex flex-col gap-3 rounded-2xl border border-card-border/40 p-4">
								{#if language === 'en'}
									<label class="flex flex-col gap-1.5"><span class={LABEL}>Icon</span>
										<select data-about-card-icon bind:value={card.icon} disabled={readOnly} class={FIELD}>{#each iconOptions(card.icon) as option (option.value)}<option value={option.value}>{option.label}</option>{/each}</select>
									</label>
									<label class="flex flex-col gap-1.5"><span class={LABEL}>Title *</span><input data-about-card-title bind:value={card.titleEn} disabled={readOnly} class={FIELD} /></label>
									<label class="flex flex-col gap-1.5"><span class={LABEL}>Text *</span><textarea data-about-card-text bind:value={card.textEn} rows="3" disabled={readOnly} class="{FIELD} resize-y"></textarea></label>
									{#if !readOnly}
										<div class="flex flex-wrap gap-2">
											<button type="button" data-about-card-up disabled={index === 0} class={BUTTON} onclick={() => { const [moved] = form.cards.splice(index, 1); form.cards.splice(index - 1, 0, moved!); }}>Move up</button>
											<button type="button" data-about-card-down disabled={index === form.cards.length - 1} class={BUTTON} onclick={() => { const [moved] = form.cards.splice(index, 1); form.cards.splice(index + 1, 0, moved!); }}>Move down</button>
											<button type="button" data-about-card-remove class={BUTTON} onclick={() => form.cards.splice(index, 1)}>Remove card</button>
										</div>
									{/if}
								{:else}
									<label class="flex flex-col gap-1.5" lang="bn"><span class={LABEL} lang="en">Title (Bangla)</span><span class={HINT} lang="en">English: {card.titleEn || '-'}</span><input data-about-card-title-bn bind:value={card.titleBn} disabled={readOnly} class={FIELD} /></label>
									<label class="flex flex-col gap-1.5" lang="bn"><span class={LABEL} lang="en">Text (Bangla)</span><span class={HINT} lang="en">English: {card.textEn || '-'}</span><textarea data-about-card-text-bn bind:value={card.textBn} rows="3" disabled={readOnly} class="{FIELD} resize-y"></textarea></label>
								{/if}
								{#if errors[`card.${index}`]}<span data-about-field-error={`card.${index}`} role="alert" lang="en" class="text-sm font-medium text-ink">{errors[`card.${index}`]}</span>{/if}
							</div>
						{/each}
						{#if errors.cards}<span data-about-field-error="cards" role="alert" class="text-sm font-medium text-ink">{errors.cards}</span>{/if}
						{#if language === 'en' && !readOnly}<button type="button" data-about-add-card class="{BUTTON} w-fit" onclick={() => form.cards.push(emptyCard())}>Add a card</button>{/if}
					</div>
				</section>
			{/if}
			{#if shown('approach')}
				<section data-about-part="approach" class="flex flex-col gap-5 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
					<h2 class="m-0 font-display text-lg font-semibold text-ink">Treatment approach</h2>
					{@render one('Heading *', 'approachHeadingEn', 'approachHeadingBn', errors.approachHeadingEn)}
					{@render one('Paragraphs *', 'approachEn', 'approachBn', errors.approachEn, 7, 'Press Enter twice for a new paragraph.')}
				</section>
			{/if}
			{#if shown('chambers')}
				<section data-about-part="chambers" class="flex flex-col gap-5 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
					<h2 class="m-0 font-display text-lg font-semibold text-ink">Where I see patients</h2>
					<p data-chambers-note class="m-0 rounded-xl bg-mist px-4 py-3 font-body text-sm text-brand">The cards under this heading are made from your <a href="/dashboard/chambers" class="font-medium text-brand underline">Chambers</a> (name, address, fee, weekly hours and a photo) and from the online hours in <a href="/dashboard/settings" class="font-medium text-brand underline">Settings</a>.</p>
					{@render one('Heading *', 'placesHeadingEn', 'placesHeadingBn', errors.placesHeadingEn)}
					{@render one('Introduction *', 'placesIntroEn', 'placesIntroBn', errors.placesIntroEn, 3)}
					{@render one('Online card: title *', 'onlineTitleEn', 'onlineTitleBn', errors.onlineTitleEn)}
					{@render one('Online card: second line', 'onlineLineEn', 'onlineLineBn', undefined, 0, 'Shown where a chamber shows its address.')}
					{@render picture('onlineImage')}
				</section>
			{/if}

			{#if errors.pictures}<span data-about-field-error="pictures" role="alert" class="text-sm font-medium text-ink">{errors.pictures}</span>{/if}
			{#if notice}<span data-about-notice role="alert" class="text-sm font-medium text-ink">{notice}</span>{/if}
			{#if !readOnly}
				<div class="flex flex-wrap gap-3">
					<button type="submit" data-save data-about-save disabled={save.isPending} class={PRIMARY}>{save.isPending ? 'Saving...' : first ? 'Save About page' : `Save ${ABOUT_SECTIONS.find((part) => part.key === section)?.label.toLowerCase()}`}</button>
				</div>
			{/if}
		</form>
	</div>
{/if}
