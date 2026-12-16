<script lang="ts">
	import { onDestroy, tick, untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { BLOG_KEY, createBlogPost, getBlogPost, queryKeys, readSavedPicture, updateBlogPost } from '../../lib/api/api';
	import { setBackendUrl, type BlogRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { pictureProblem, resizePicture } from '../../lib/images/resize';
	import { blogProblemText, changesFromForm, emptyBlogForm, emptyImage, emptyList, emptyText, formFromBlog, keptAfter, sectionsChanged, sectionsOf, settleOpenText, textOf, validateBlogForm, type BlogForm, type BlogFormErrors, type ImageRow } from '../../lib/blog/form';

	/** Add or change a blog post. The text (in both languages), the date and the pictures are kept by the backend. */
	interface Props {
		backendUrl: string;
		/** The post being changed, or null for a new one. */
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
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-4 py-2 font-body text-sm font-medium text-ink no-underline transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-50';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';
	const CARD = 'flex flex-col gap-3 rounded-2xl border border-card-border/40 p-4';

	let tab = $state<'en' | 'bn'>('en');
	let form = $state<BlogForm>(emptyBlogForm());
	let errors = $state<BlogFormErrors>({});
	let loaded = $state<BlogRecord | null>(null);
	let picture = $state<File | null>(null);
	let preview = $state<string | null>(null);
	let notice = $state('');
	let blocked = $state('');
	let fileInput = $state<HTMLInputElement>();
	let previews = $state<Record<number, string>>({});

	const existing = createQuery(() => ({ queryKey: queryKeys.blogPost(id ?? 'new'), queryFn: () => getBlogPost(id!), enabled: id !== null, staleTime: 0 }), client);

	// The saved post arrives from the backend: the form takes it once.
	$effect(() => {
		const record = existing.data;
		if (!record || loaded) return;
		untrack(() => {
			loaded = record;
			form = formFromBlog(record);
		});
	});

	onDestroy(() => {
		if (preview) URL.revokeObjectURL(preview);
		for (const url of Object.values(previews)) URL.revokeObjectURL(url);
	});

	const shownPicture = $derived(preview ?? loaded?.imageUrl ?? null);

	/** A picture is made smaller here (at most 2000 pixels wide, WebP) and only then kept to be sent to the backend. */
	async function smaller(file: File): Promise<File | null> {
		const problem = pictureProblem(file);
		if (problem) {
			notice = problem === 'size' ? 'That picture is too large (12 MB at most).' : 'Please choose a JPG, PNG or WebP picture.';
			return null;
		}
		try {
			const result = await resizePicture(file);
			notice = '';
			return result;
		} catch {
			notice = 'This picture could not be read. Please choose another one.';
			return null;
		}
	}

	async function chooseMain(file: File | undefined) {
		const result = file ? await smaller(file) : null;
		if (!result) return;
		if (preview) URL.revokeObjectURL(preview);
		picture = result;
		preview = URL.createObjectURL(result);
	}

	async function chooseSection(index: number, file: File | undefined) {
		const result = file ? await smaller(file) : null;
		if (!result) return;
		if (previews[index]) URL.revokeObjectURL(previews[index]!);
		form.images[index]!.file = result;
		previews[index] = URL.createObjectURL(result);
	}

	const sectionPicture = (index: number, row: ImageRow): string | null => previews[index] ?? row.url;

	/** Moving a row moves its picture preview with it. */
	function forgetPreviews() {
		for (const url of Object.values(previews)) URL.revokeObjectURL(url);
		previews = {};
		form.images.forEach((row, index) => {
			if (row.file) previews[index] = URL.createObjectURL(row.file);
		});
	}

	/** A picture for each image section, in order: the one just chosen, or the saved one read again (the backend needs all of them every time the sections are sent). */
	async function sectionBlobs(): Promise<Blob[]> {
		const blobs: Blob[] = [];
		for (const row of form.images) {
			if (row.file) {
				blobs.push(row.file);
				continue;
			}
			const saved = row.url ? await readSavedPicture(row.url).catch(() => null) : null;
			if (!saved) throw new Error('A picture of an image section could not be read again. Please upload that picture once more.');
			blobs.push(saved);
		}
		return blobs;
	}

	const save = createMutation(
		() => ({
			mutationFn: async () => {
				const sections = sectionsOf(form);
				if (id && loaded) {
					const changed = sectionsChanged(loaded, form);
					return updateBlogPost(id, changesFromForm(loaded, form), { image: picture, sectionImages: changed ? await sectionBlobs() : [] }, changed ? sections : undefined);
				}
				return createBlogPost(textOf(form), sections, { image: picture, sectionImages: await sectionBlobs() });
			},
		}),
		client,
	);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));

	/** Earlier fields come first, then text sections, image sections and list sections. */
	const fieldPlace = (key: string) => {
		const top = ['titleLeadEn', 'date', 'image', 'introEn', 'texts'].indexOf(key);
		if (top >= 0) return top;
		const section = /^(text|image|list)\.(\d+)$/.exec(key);
		if (!section) return 100;
		const group = section[1] === 'text' ? 10 : section[1] === 'image' ? 20 : 30;
		return group + Number(section[2]);
	};

	/** Names of the empty fields, in the order the form asks for them. */
	function stillNeeded(found: BlogFormErrors): string {
		const names = Object.keys(found).sort((a, b) => fieldPlace(a) - fieldPlace(b)).map((key) => {
			const text = /^text\.(\d+)$/.exec(key);
			if (text) return `Text section ${Number(text[1]) + 1}`;
			const image = /^image\.(\d+)$/.exec(key);
			if (image) return `Image section ${Number(image[1]) + 1}`;
			const list = /^list\.(\d+)$/.exec(key);
			if (list) return `List section ${Number(list[1]) + 1}`;
			if (key === 'titleLeadEn') return 'Title';
			if (key === 'date') return 'Date';
			if (key === 'introEn') return 'Introduction';
			if (key === 'image') return 'Main picture';
			if (key === 'texts') return 'A text section';
			return found[key] ?? key;
		});
		return names.join(', ');
	}

	/** Move the page to the first empty field and put the cursor there, so the Add post button does not pull the view back down. */
	function showFirstMissing(found: BlogFormErrors) {
		const key = Object.keys(found).sort((a, b) => fieldPlace(a) - fieldPlace(b))[0];
		if (!key) return;
		const mark = document.querySelector(`[data-blog-field-error="${CSS.escape(key)}"]`);
		const box = mark?.closest('[data-blog-row], [data-field]') ?? mark?.parentElement;
		const input = box?.querySelector<HTMLElement>('input:not([type="file"]), textarea, select');
		input?.focus({ preventScroll: true });
		(input ?? box)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (save.isPending || (id && !loaded)) return;
		errors = validateBlogForm(form, { creating: id === null, hasImage: picture !== null });
		if (Object.keys(errors).length > 0) {
			tab = Object.keys(errors).every((key) => key.endsWith('Bn')) ? 'bn' : 'en';
			const needed = stillNeeded(errors);
			blocked = `${id ? 'Changes not saved.' : 'Post not added.'} Still needed: ${needed}.`;
			toast(id ? 'Changes not saved' : 'Post not added', 'error', `Still needed: ${needed}.`);
			await tick();
			showFirstMissing(errors);
			return;
		}
		blocked = '';
		try {
			await save.mutateAsync();
			await client().invalidateQueries({ queryKey: BLOG_KEY });
			sessionStorage.setItem(FLASH_KEY, id ? 'Post saved.' : 'Post added.');
			window.location.assign('/dashboard/blog');
		} catch (error) {
			if (!isApiError(error) && error instanceof Error) return toast(id ? 'Post not saved' : 'Post not added', 'error', error.message);
			const status = isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0;
			toast(id ? 'Post not saved' : 'Post not added', 'error', blogProblemText(status, isApiError(error) ? error.message : ''));
		}
	}

	function move<T>(list: T[], index: number, by: -1 | 1) {
		const [row] = list.splice(index, 1);
		list.splice(index + by, 0, row!);
	}

	// A new empty text section stays under the images already on the page.
	$effect(() => {
		form.texts.forEach((row) => { row.headingEn; row.bodyEn; row.headingBn; row.bodyBn; });
		untrack(() => settleOpenText(form));
	});

	/** Image rows that show on the page straight after this text section. */
	const imagesAfter = (textIndex: number) => form.images.map((_, index) => index).filter((index) => keptAfter(form.images[index]!.after, form.texts.length) === textIndex + 1);

	/** List rows that show on the page straight after this text section. */
	const listsAfter = (textIndex: number) => form.lists.map((_, index) => index).filter((index) => keptAfter(form.lists[index]!.after, form.texts.length) === textIndex + 1);
</script>

{#snippet rowTools(list: unknown[], index: number, kind: string, onMoved?: () => void)}
	<div class="flex flex-wrap gap-2">
		<button type="button" data-blog-up={kind} disabled={index === 0} class={BUTTON} onclick={() => { move(list, index, -1); onMoved?.(); }}>Move up</button>
		<button type="button" data-blog-down={kind} disabled={index === list.length - 1} class={BUTTON} onclick={() => { move(list, index, 1); onMoved?.(); }}>Move down</button>
		<button type="button" data-blog-remove={kind} class={BUTTON} onclick={() => { list.splice(index, 1); onMoved?.(); }}>Remove</button>
	</div>
{/snippet}

{#if id && existing.isPending && !loaded}
	<p data-blog-loading class="m-0 font-body text-sm text-muted">Loading the post...</p>
{:else if id && existing.isError}
	<div data-blog-error role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
		<p class="m-0 font-body text-sm font-medium text-ink">{isApiError(existing.error) && existing.error.status === 404 ? 'That post no longer exists.' : blogProblemText(isApiError(existing.error) && !existing.error.isNetworkError ? existing.error.status : 0, isApiError(existing.error) ? existing.error.message : '')}</p>
		<a href="/dashboard/blog" class={BUTTON}>Back to the blog</a>
	</div>
{:else}
	<div role="tablist" aria-label="Language of this content" data-language-tabs class="mb-5 inline-flex rounded-xl bg-surface p-1 shadow-[0_1px_2px_rgb(20_20_20/0.05)]">
		<button type="button" role="tab" data-language-tab="en" aria-selected={tab === 'en'} onclick={() => (tab = 'en')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', tab === 'en' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>English</button>
		<button type="button" role="tab" data-language-tab="bn" lang="bn" aria-selected={tab === 'bn'} onclick={() => (tab = 'bn')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', tab === 'bn' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>বাংলা (Bangla)</button>
	</div>

	<form data-blog-form onsubmit={submit} novalidate class="flex flex-col gap-6">
		<div class="flex flex-col gap-6 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
			<div data-en-panel hidden={tab !== 'en'} class="flex flex-col gap-6">
				<label data-field data-key="title" class="flex flex-col gap-2">
					<span class={LABEL}>Title: bold first line *</span>
					<input data-input data-blog-field="titleLeadEn" bind:value={form.titleLeadEn} autocomplete="off" aria-invalid={errors.titleLeadEn ? 'true' : undefined} class={FIELD} />
					{#if errors.titleLeadEn}<span data-error data-blog-field-error="titleLeadEn" role="alert" class="text-sm font-medium text-ink">{errors.titleLeadEn}</span>{/if}
				</label>
				<label data-field data-key="titleRest" class="flex flex-col gap-2">
					<span class={LABEL}>Title: lighter second line</span>
					<input data-input data-blog-field="titleRestEn" bind:value={form.titleRestEn} autocomplete="off" class={FIELD} />
					<span class={HINT}>Optional. The headline is the two lines together.</span>
				</label>
				<label data-field data-key="date" class="flex flex-col gap-2">
					<span class={LABEL}>Date *</span>
					<input type="date" data-input data-blog-field="date" bind:value={form.date} aria-invalid={errors.date ? 'true' : undefined} class={FIELD} />
					{#if errors.date}<span data-error data-blog-field-error="date" role="alert" class="text-sm font-medium text-ink">{errors.date}</span>{/if}
				</label>
				<div data-field data-key="image" class="flex flex-col gap-2">
					<span class={LABEL}>Main picture *</span>
					<div class="flex flex-wrap items-center gap-4 rounded-2xl border border-card-border/50 p-3">
						<div class="grid h-24 w-36 shrink-0 place-items-center overflow-hidden rounded-xl bg-mist text-xs text-muted">
							{#if shownPicture}<img data-blog-photo src={shownPicture} alt="" class="size-full object-cover" />{:else}No picture yet{/if}
						</div>
						<div class="flex min-w-0 flex-1 flex-col gap-1">
							<span class="font-body text-sm font-medium text-ink">{shownPicture ? 'Change the picture' : 'Add a picture'}</span>
							<span class={HINT}>JPG, PNG or WebP.</span>
							{#if picture}<span data-blog-photo-name class={HINT}>{picture.name}</span>{/if}
						</div>
						<input bind:this={fileInput} type="file" aria-label="Main picture" data-image-file data-blog-file accept="image/jpeg,image/png,image/webp" class="sr-only" tabindex="-1" onchange={(event) => chooseMain(event.currentTarget.files?.[0])} />
						<button type="button" data-blog-upload onclick={() => fileInput?.click()} class={PRIMARY}>Upload picture</button>
					</div>
					{#if errors.image}<span data-error data-blog-field-error="image" role="alert" class="text-sm font-medium text-ink">{errors.image}</span>{/if}
				</div>
				<label data-field data-key="intro" class="flex flex-col gap-2">
					<span class={LABEL}>Introduction *</span>
					<textarea data-input data-blog-field="introEn" bind:value={form.introEn} rows="5" aria-invalid={errors.introEn ? 'true' : undefined} class="{FIELD} resize-y"></textarea>
					<span class={HINT}>Press Enter twice for a new paragraph.</span>
					{#if errors.introEn}<span data-error data-blog-field-error="introEn" role="alert" class="text-sm font-medium text-ink">{errors.introEn}</span>{/if}
				</label>

				<div class="flex flex-col gap-3" data-blog-group="page">
					<span class={LABEL}>Text sections *</span>
					{#each form.texts as row, textIndex (textIndex)}
						<div data-blog-row="text" class={CARD}>
							<span class={HINT}>Text section {textIndex + 1}</span>
							<label class="flex flex-col gap-1.5"><span class={LABEL}>Heading *</span><input data-blog-text-heading bind:value={row.headingEn} aria-invalid={errors[`text.${textIndex}`] ? 'true' : undefined} class={FIELD} /></label>
							<label class="flex flex-col gap-1.5"><span class={LABEL}>Text *</span><textarea data-blog-text-body bind:value={row.bodyEn} rows="5" class="{FIELD} resize-y"></textarea><span class={HINT}>Press Enter twice for a new paragraph.</span></label>
							{@render rowTools(form.texts, textIndex, 'text')}
							{#if errors[`text.${textIndex}`]}<span data-blog-field-error={`text.${textIndex}`} role="alert" class="text-sm font-medium text-ink">{errors[`text.${textIndex}`]}</span>{/if}
						</div>
						{#each imagesAfter(textIndex) as index (index)}
							<div data-blog-row="image" class={CARD}>
								<span class={HINT}>Image section {index + 1}</span>
								<label class="flex flex-col gap-1.5"><span class={LABEL}>Heading *</span><input data-blog-heading bind:value={form.images[index].headingEn} aria-invalid={errors[`image.${index}`] ? 'true' : undefined} class={FIELD} /></label>
								<label class="flex flex-col gap-1.5"><span class={LABEL}>Lead-in sentence</span><input data-blog-lead bind:value={form.images[index].leadEn} class={FIELD} /></label>
								<label class="flex flex-col gap-1.5"><span class={LABEL}>List items</span><textarea data-blog-items bind:value={form.images[index].itemsEn} rows="4" class="{FIELD} resize-y"></textarea><span class={HINT}>One item per line.</span></label>
								<label class="flex flex-col gap-1.5"><span class={LABEL}>Closing sentence</span><input data-blog-closing bind:value={form.images[index].closingEn} class={FIELD} /></label>
								<label class="flex flex-col gap-1.5"><span class={LABEL}>Picture side</span><select data-blog-side bind:value={form.images[index].side} class={FIELD}><option value="Right">Right</option><option value="Left">Left</option></select></label>
								<div class="flex flex-wrap items-center gap-4 rounded-2xl border border-card-border/50 p-3">
									<div class="grid h-20 w-28 shrink-0 place-items-center overflow-hidden rounded-xl bg-mist text-xs text-muted">{#if sectionPicture(index, form.images[index])}<img data-blog-section-photo src={sectionPicture(index, form.images[index])} alt="" class="size-full object-cover" />{:else}No picture{/if}</div>
									<span class="min-w-0 flex-1 font-body text-sm font-medium text-ink">Picture of this section *</span>
									<input type="file" aria-label="Picture of this section" data-image-file data-blog-section-file accept="image/jpeg,image/png,image/webp" class="sr-only" id={`blog-section-file-${index}`} tabindex="-1" onchange={(event) => chooseSection(index, event.currentTarget.files?.[0])} />
									<label for={`blog-section-file-${index}`} data-blog-section-upload class="{PRIMARY} inline-block">Upload picture</label>
								</div>
								{@render rowTools(form.images, index, 'image', forgetPreviews)}
								{#if errors[`image.${index}`]}<span data-blog-field-error={`image.${index}`} role="alert" class="text-sm font-medium text-ink">{errors[`image.${index}`]}</span>{/if}
							</div>
						{/each}
						{#each listsAfter(textIndex) as index (index)}
							<div data-blog-row="list" class={CARD}>
								<span class={HINT}>List section {index + 1}</span>
								<label class="flex flex-col gap-1.5"><span class={LABEL}>Heading *</span><input data-blog-heading bind:value={form.lists[index].headingEn} aria-invalid={errors[`list.${index}`] ? 'true' : undefined} class={FIELD} /></label>
								<label class="flex flex-col gap-1.5"><span class={LABEL}>Lead-in sentence</span><input data-blog-lead bind:value={form.lists[index].leadEn} class={FIELD} /></label>
								<label class="flex flex-col gap-1.5"><span class={LABEL}>List items</span><textarea data-blog-items bind:value={form.lists[index].itemsEn} rows="4" class="{FIELD} resize-y"></textarea><span class={HINT}>One item per line.</span></label>
								<label class="flex flex-col gap-1.5"><span class={LABEL}>Closing sentence</span><input data-blog-closing bind:value={form.lists[index].closingEn} class={FIELD} /></label>
								{@render rowTools(form.lists, index, 'list')}
								{#if errors[`list.${index}`]}<span data-blog-field-error={`list.${index}`} role="alert" class="text-sm font-medium text-ink">{errors[`list.${index}`]}</span>{/if}
							</div>
						{/each}
					{/each}
					{#if errors.texts}<span data-blog-field-error="texts" role="alert" class="text-sm font-medium text-ink">{errors.texts}</span>{/if}
					<button type="button" data-blog-add="text" class="{BUTTON} w-fit" onclick={() => { form.texts.push(emptyText()); settleOpenText(form); }}>Add a text section</button>
					<span class={LABEL}>Image + list sections</span>
					<button type="button" data-blog-add="image" class="{BUTTON} w-fit" onclick={() => form.images.push({ ...emptyImage(), after: String(Math.max(1, form.texts.length)) })}>Add an image section</button>
					<span class={LABEL}>List sections</span>
					<button type="button" data-blog-add="list" class="{BUTTON} w-fit" onclick={() => form.lists.push({ ...emptyList(), after: String(Math.max(1, form.texts.length)) })}>Add a list section</button>
				</div>
				{#if notice}<span data-blog-notice role="alert" class="text-sm font-medium text-ink">{notice}</span>{/if}
			</div>

			<div data-bn-panel hidden={tab !== 'bn'} class="flex flex-col gap-6" lang="bn">
				<p data-bangla-note class="m-0 rounded-xl bg-mist px-4 py-3 font-body text-sm text-brand" lang="en">The Bangla text is optional: anything left empty is shown in English on the Bangla pages. Each Bangla line in a list translates the English line at the same place. The date, the pictures and the number of sections follow the English tab.</p>
				<label class="flex flex-col gap-2"><span class={LABEL}>শিরোনাম: প্রথম লাইন</span><span class={HINT} lang="en">English: {form.titleLeadEn || '-'}</span><input data-blog-field="titleLeadBn" bind:value={form.titleLeadBn} class={FIELD} /></label>
				<label class="flex flex-col gap-2"><span class={LABEL}>শিরোনাম: দ্বিতীয় লাইন</span><span class={HINT} lang="en">English: {form.titleRestEn || '-'}</span><input data-blog-field="titleRestBn" bind:value={form.titleRestBn} class={FIELD} /></label>
				<label class="flex flex-col gap-2"><span class={LABEL}>ভূমিকা</span><textarea data-blog-field="introBn" bind:value={form.introBn} rows="5" class="{FIELD} resize-y"></textarea></label>
				{#each form.texts as row, index (index)}
					<div data-blog-row="text-bn" class={CARD}>
						<span class={HINT} lang="en">Text section {index + 1}: {row.headingEn || '-'}</span>
						<label class="flex flex-col gap-1.5"><span class={LABEL}>শিরোনাম</span><input data-blog-text-heading-bn bind:value={row.headingBn} class={FIELD} /></label>
						<label class="flex flex-col gap-1.5"><span class={LABEL}>লেখা</span><textarea data-blog-text-body-bn bind:value={row.bodyBn} rows="5" class="{FIELD} resize-y"></textarea></label>
					</div>
				{/each}
				{#each form.images as row, index (index)}
					<div data-blog-row="image-bn" class={CARD}>
						<span class={HINT} lang="en">Image section {index + 1}: {row.headingEn || '-'}</span>
						<label class="flex flex-col gap-1.5"><span class={LABEL}>শিরোনাম</span><input data-blog-heading-bn bind:value={row.headingBn} class={FIELD} /></label>
						<label class="flex flex-col gap-1.5"><span class={LABEL}>ভূমিকার বাক্য</span><input data-blog-lead-bn bind:value={row.leadBn} class={FIELD} /></label>
						<label class="flex flex-col gap-1.5"><span class={LABEL}>তালিকা</span><textarea data-blog-items-bn bind:value={row.itemsBn} rows="4" class="{FIELD} resize-y"></textarea></label>
						<label class="flex flex-col gap-1.5"><span class={LABEL}>শেষ বাক্য</span><input data-blog-closing-bn bind:value={row.closingBn} class={FIELD} /></label>
					</div>
				{/each}
				{#each form.lists as row, index (index)}
					<div data-blog-row="list-bn" class={CARD}>
						<span class={HINT} lang="en">List section {index + 1}: {row.headingEn || '-'}</span>
						<label class="flex flex-col gap-1.5"><span class={LABEL}>শিরোনাম</span><input data-blog-heading-bn bind:value={row.headingBn} class={FIELD} /></label>
						<label class="flex flex-col gap-1.5"><span class={LABEL}>ভূমিকার বাক্য</span><input data-blog-lead-bn bind:value={row.leadBn} class={FIELD} /></label>
						<label class="flex flex-col gap-1.5"><span class={LABEL}>তালিকা</span><textarea data-blog-items-bn bind:value={row.itemsBn} rows="4" class="{FIELD} resize-y"></textarea></label>
						<label class="flex flex-col gap-1.5"><span class={LABEL}>শেষ বাক্য</span><input data-blog-closing-bn bind:value={row.closingBn} class={FIELD} /></label>
					</div>
				{/each}
			</div>
		</div>

		<div class="flex flex-wrap gap-3">
			{#if blocked}<p data-blog-form-error role="alert" class="m-0 w-full basis-full rounded-xl border border-[#b42318]/30 bg-white px-4 py-3 font-body text-sm font-medium text-ink">{blocked}</p>{/if}
			<a href="/dashboard/blog" data-blog-cancel class={BUTTON}>Cancel</a>
			<button type="submit" data-save data-blog-save disabled={save.isPending} class={PRIMARY}>{save.isPending ? 'Saving...' : id ? 'Save changes' : 'Add post'}</button>
		</div>
	</form>
{/if}
