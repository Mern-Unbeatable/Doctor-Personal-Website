<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { VIDEO_KEY, createVideo, getVideo, queryKeys, updateVideo } from '../../lib/api/api';
	import { setBackendUrl, type VideoRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { pictureProblem, resizePicture } from '../../lib/images/resize';
	import { bodyFromForm, changesFromForm, emptyVideoForm, formFromVideo, validateVideoForm, videoProblemText, type VideoForm, type VideoFormErrors } from '../../lib/videos/form';
	import { youtubeThumbnailUrl, parseYoutubeId } from '../../lib/videos/content';

	/** Add or change a health video. The title (in both languages), the YouTube link and the optional picture are kept by the backend. */
	interface Props {
		backendUrl: string;
		/** The video being changed, or null for a new one. */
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

	let tab = $state<'en' | 'bn'>('en');
	let form = $state<VideoForm>(emptyVideoForm());
	let errors = $state<VideoFormErrors>({});
	let loaded = $state<VideoRecord | null>(null);
	let picture = $state<File | null>(null);
	let preview = $state<string | null>(null);
	let removePicture = $state(false);
	let notice = $state('');
	let fileInput = $state<HTMLInputElement>();

	const existing = createQuery(() => ({ queryKey: queryKeys.video(id ?? 'new'), queryFn: () => getVideo(id!), enabled: id !== null, staleTime: 0 }), client);

	// The saved video arrives from the backend: the form takes it once.
	$effect(() => {
		const record = existing.data;
		if (!record || loaded) return;
		untrack(() => {
			loaded = record;
			form = formFromVideo(record);
		});
	});

	onDestroy(() => {
		if (preview) URL.revokeObjectURL(preview);
	});

	/** What the picture box shows: the one chosen now, the saved one, or the picture YouTube has for the link. */
	const youtubeId = $derived(parseYoutubeId(form.url.trim()));
	const ownPicture = $derived(preview ?? (removePicture ? null : (loaded?.imageUrl ?? null)));
	const shownPicture = $derived(ownPicture ?? (youtubeId ? youtubeThumbnailUrl(youtubeId) : null));

	/** The picture is made smaller here (at most 2000 pixels wide, WebP) and only then kept to be sent to the backend. */
	async function choosePicture(file: File | undefined) {
		if (!file) return;
		const problem = pictureProblem(file);
		if (problem) {
			notice = problem === 'size' ? 'That picture is too large (12 MB at most).' : 'Please choose a JPG, PNG or WebP picture.';
			return;
		}
		try {
			const smaller = await resizePicture(file);
			notice = '';
			if (preview) URL.revokeObjectURL(preview);
			picture = smaller;
			preview = URL.createObjectURL(smaller);
			removePicture = false;
		} catch {
			notice = 'This picture could not be read. Please choose another one.';
		}
	}

	const save = createMutation(
		() => ({
			mutationFn: async () => {
				if (id && loaded) return updateVideo(id, changesFromForm(loaded, form), picture, removePicture);
				return createVideo(bodyFromForm(form), picture);
			},
		}),
		client,
	);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (save.isPending || (id && !loaded)) return;
		errors = validateVideoForm(form);
		if (Object.keys(errors).length > 0) {
			tab = 'en';
			return;
		}
		try {
			if (!(id && loaded && Object.keys(changesFromForm(loaded, form)).length === 0 && !picture && !removePicture)) await save.mutateAsync();
			await client().invalidateQueries({ queryKey: VIDEO_KEY });
			sessionStorage.setItem(FLASH_KEY, id ? 'Video saved.' : 'Video added.');
			window.location.assign('/dashboard/videos');
		} catch (error) {
			const status = isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0;
			toast(id ? 'Video not saved' : 'Video not added', 'error', videoProblemText(status, isApiError(error) ? error.message : ''));
		}
	}
</script>

{#if id && existing.isPending && !loaded}
	<p data-video-loading class="m-0 font-body text-sm text-muted">Loading the video...</p>
{:else if id && existing.isError}
	<div data-video-error role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
		<p class="m-0 font-body text-sm font-medium text-ink">{isApiError(existing.error) && existing.error.status === 404 ? 'That video no longer exists.' : videoProblemText(isApiError(existing.error) && !existing.error.isNetworkError ? existing.error.status : 0, isApiError(existing.error) ? existing.error.message : '')}</p>
		<a href="/dashboard/videos" class={BUTTON}>Back to the videos</a>
	</div>
{:else}
	<div role="tablist" aria-label="Language of this content" data-language-tabs class="mb-5 inline-flex rounded-xl bg-surface p-1 shadow-[0_1px_2px_rgb(20_20_20/0.05)]">
		<button type="button" role="tab" data-language-tab="en" aria-selected={tab === 'en'} onclick={() => (tab = 'en')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', tab === 'en' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>English</button>
		<button type="button" role="tab" data-language-tab="bn" lang="bn" aria-selected={tab === 'bn'} onclick={() => (tab = 'bn')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', tab === 'bn' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>বাংলা (Bangla)</button>
	</div>

	<form data-video-form onsubmit={submit} novalidate class="flex flex-col gap-6">
		<div class="flex flex-col gap-6 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
			<div data-en-panel hidden={tab !== 'en'} class="flex flex-col gap-6">
				<label data-field data-key="title" class="flex flex-col gap-2">
					<span class={LABEL}>Video title *</span>
					<input data-input data-video-field="titleEn" bind:value={form.titleEn} placeholder="Understanding Diabetes: A Simple Guide" autocomplete="off" aria-invalid={errors.titleEn ? 'true' : undefined} class={FIELD} />
					{#if errors.titleEn}<span data-error data-video-field-error="titleEn" role="alert" class="text-sm font-medium text-ink">{errors.titleEn}</span>{/if}
				</label>
				<label data-field data-key="url" class="flex flex-col gap-2">
					<span class={LABEL}>YouTube link *</span>
					<input data-input data-video-field="url" bind:value={form.url} placeholder="https://www.youtube.com/watch?v=..." autocomplete="off" aria-invalid={errors.url ? 'true' : undefined} class={FIELD} />
					<span class={HINT}>Paste the video address from YouTube. A normal link, a youtu.be link or a Short link all work.</span>
					{#if errors.url}<span data-error data-video-field-error="url" role="alert" class="text-sm font-medium text-ink">{errors.url}</span>{/if}
				</label>
				<div data-field data-key="picture" class="flex flex-col gap-2">
					<span class={LABEL}>Picture</span>
					<div class="flex flex-wrap items-center gap-4 rounded-2xl border border-card-border/50 p-3">
						<div class="grid h-24 w-36 shrink-0 place-items-center overflow-hidden rounded-xl bg-mist text-xs text-muted">
							{#if shownPicture}<img data-video-photo src={shownPicture} alt="" class="size-full object-cover" />{:else}No picture yet{/if}
						</div>
						<div class="flex min-w-0 flex-1 flex-col gap-1">
							<span class="font-body text-sm font-medium text-ink">{ownPicture ? 'Change the picture' : 'Add a picture'}</span>
							<span class={HINT}>Optional. Without a picture, the one YouTube shows for the video is used.</span>
							{#if picture}<span data-video-photo-name class={HINT}>{picture.name}</span>{/if}
						</div>
						<input bind:this={fileInput} type="file" aria-label="Picture" data-image-file data-video-file accept="image/jpeg,image/png,image/webp" class="sr-only" tabindex="-1" onchange={(event) => choosePicture(event.currentTarget.files?.[0])} />
						<button type="button" data-video-upload onclick={() => fileInput?.click()} class={PRIMARY}>Upload picture</button>
						{#if ownPicture}<button type="button" data-video-remove-picture onclick={() => { if (preview) URL.revokeObjectURL(preview); preview = null; picture = null; removePicture = true; }} class={BUTTON}>Remove picture</button>{/if}
					</div>
					{#if notice}<span data-video-notice role="alert" class="text-sm font-medium text-ink">{notice}</span>{/if}
				</div>
			</div>

			<div data-bn-panel hidden={tab !== 'bn'} class="flex flex-col gap-6" lang="bn">
				<p data-bangla-note class="m-0 rounded-xl bg-mist px-4 py-3 font-body text-sm text-brand" lang="en">The Bangla title is optional: left empty, the Bangla Blog page shows the English title. The YouTube link and the picture are the same in both languages.</p>
				<label class="flex flex-col gap-2">
					<span class={LABEL}>ভিডিওর শিরোনাম</span>
					<span class={HINT} lang="en">English: {form.titleEn || '-'}</span>
					<input data-video-field="titleBn" bind:value={form.titleBn} autocomplete="off" class={FIELD} />
				</label>
			</div>
		</div>

		<div class="flex flex-wrap gap-3">
			<a href="/dashboard/videos" data-video-cancel class={BUTTON}>Cancel</a>
			<button type="submit" data-save data-video-save disabled={save.isPending} class={PRIMARY}>{save.isPending ? 'Saving...' : id ? 'Save changes' : 'Add video'}</button>
		</div>
	</form>
{/if}
