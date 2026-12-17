<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { CHAMBER_KEY, createChamber, getChamber, queryKeys, removeChamberCharge, saveChamberCharge, updateChamber } from '../../lib/api/api';
	import { setBackendUrl, type ChamberRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { CHARGE_TYPE_OPTIONS, takaPrice } from '../../lib/finance/charge';
	import { bodyFromForm, chargeChanged, changesFromForm, emptyChamberForm, formFromChamber, validateChamberForm, type ChamberForm, type ChamberFormErrors } from '../../lib/chambers/form';
	import { problemText } from '../../lib/chambers/problems';
	import { pictureProblem, resizePicture } from '../../lib/images/resize';

	/**
	 * Add or change a chamber. The names, address, fee, days, hours, picture and hospital charge are kept by the backend.
	 * A percentage is PATCH hospitalCharge "PERCENT" with hospitalChargeAmount from 0 to 100.
	 */
	interface Props {
		backendUrl: string;
		/** The chamber being changed, or null for a new one. */
		id: string | null;
		/** Its hospital charge, from this website. */
		charge?: { chargeType: string; hospitalCharge: string };
	}

	let { backendUrl, id, charge }: Props = $props();
	setBackendUrl(untrack(() => backendUrl));

	const client = () => getQueryClient();
	const DAY_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
	const FLASH_KEY = 'dr-flash';
	const FIELD =
		'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-3 font-body text-[0.95rem] text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 aria-invalid:border-ink aria-invalid:ring-2 aria-invalid:ring-ink/20';
	const LABEL = 'font-body text-sm font-medium text-ink';
	const HINT = 'font-body text-xs text-muted';
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-5 py-2.5 font-body text-sm font-medium text-ink no-underline transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-50';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';

	let tab = $state<'en' | 'bn'>('en');
	let form = $state<ChamberForm>({ ...emptyChamberForm(), ...(charge ? { chargeType: (charge.chargeType as ChamberForm['chargeType']) ?? 'none', hospitalCharge: charge.hospitalCharge } : {}) });
	let errors = $state<ChamberFormErrors>({});
	let picture = $state<File | null>(null);
	let preview = $state<string | null>(null);
	/** True after Remove photo, until a new picture is chosen or the saved one is cleared. */
	let removePicture = $state(false);
	let removing = $state(false);
	let loaded = $state<ChamberRecord | null>(null);
	let fileInput = $state<HTMLInputElement | undefined>();
	let notice = $state('');

	const existing = createQuery(() => ({ queryKey: queryKeys.chamber(id ?? 'new'), queryFn: () => getChamber(id!), enabled: id !== null, staleTime: 0 }), client);

	// The saved chamber arrives from the backend: the form takes it once (what was typed meanwhile is not overwritten).
	$effect(() => {
		const record = existing.data;
		if (!record || loaded) return;
		untrack(() => {
			loaded = record;
			form = formFromChamber(record, charge);
		});
	});

	onDestroy(() => {
		if (preview) URL.revokeObjectURL(preview);
	});

	const shownPicture = $derived(preview ?? (removePicture ? null : (loaded?.imageUrl ?? null)));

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
				let chamber: ChamberRecord;
				if (id && loaded) chamber = await updateChamber(id, changesFromForm(loaded, form), picture, removePicture);
				else {
					chamber = await createChamber(bodyFromForm(form), picture);
					const extra = changesFromForm(chamber, form);
					if (Object.keys(extra).length > 0) chamber = await updateChamber(chamber.id, extra);
				}
				// The charge itself is on the PATCH above. This copy is only for a list that leaves the charge off.
				if (form.chargeType === 'percent' && (chargeChanged(form, charge) || id === null)) {
					await saveChamberCharge(chamber.id, { chargeType: form.chargeType, hospitalCharge: form.hospitalCharge });
				} else if (form.chargeType !== 'percent') {
					await removeChamberCharge(chamber.id).catch(() => undefined);
				}
				return chamber;
			},
		}),
		client,
	);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (save.isPending || (id && !loaded)) return;
		errors = validateChamberForm(form);
		if (Object.keys(errors).length > 0) {
			// Show the tab that holds the first problem.
			tab = errors.nameBn && !errors.nameEn && !errors.addressEn && !errors.fee && !errors.hospitalCharge && !errors.days && !errors.opensAt && !errors.closesAt ? 'bn' : 'en';
			return;
		}
		try {
			await save.mutateAsync();
			await client().invalidateQueries({ queryKey: CHAMBER_KEY });
			sessionStorage.setItem(FLASH_KEY, id ? 'Chamber saved.' : 'Chamber added.');
			window.location.assign('/dashboard/chambers');
		} catch (error) {
			const status = isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0;
			const raw = isApiError(error) ? (error.data as { errors?: Record<string, unknown> }).errors : undefined;
			const said = (key: string): string => {
				const value = raw?.[key];
				if (typeof value === 'string') return value;
				return Array.isArray(value) && typeof value[0] === 'string' ? value[0] : '';
			};
			const refused = said('hospitalChargeAmount') || said('hospitalCharge') || (status === 422 && form.chargeType === 'percent' && isApiError(error) ? error.message : '');
			if (status === 422 && refused) {
				errors = { ...errors, hospitalCharge: refused };
				tab = 'en';
				return;
			}
			toast(id ? 'Chamber not saved' : 'Chamber not added', 'error', problemText(status, isApiError(error) ? error.message : ''));
		}
	}

	const feeBlur = () => (form.fee = form.fee.trim() ? takaPrice(form.fee) : form.fee);

	/** Clears the picture. A chamber that already exists is updated with `{ imageUrl: null }`. A new one only drops the file that was chosen. */
	async function removePhoto() {
		if (removing) return;
		if (preview) URL.revokeObjectURL(preview);
		preview = null;
		picture = null;
		if (fileInput) fileInput.value = '';
		notice = '';
		const savedUrl = loaded?.imageUrl;
		removePicture = true;
		if (!id || !savedUrl) return;
		removing = true;
		try {
			const saved = await updateChamber(id, {}, null, true);
			if (loaded) loaded = { ...loaded, imageUrl: saved.imageUrl ?? null };
			removePicture = Boolean(saved.imageUrl);
			await client().invalidateQueries({ queryKey: CHAMBER_KEY });
		} catch (error) {
			removePicture = false;
			const status = isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0;
			toast('Picture not removed', 'error', problemText(status, isApiError(error) ? error.message : ''));
		} finally {
			removing = false;
		}
	}
</script>

{#if id && existing.isPending && !loaded}
	<p data-chamber-loading class="m-0 font-body text-sm text-muted">Loading the chamber...</p>
{:else if id && existing.isError}
	<div data-chamber-error role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
		<p class="m-0 font-body text-sm font-medium text-ink">{isApiError(existing.error) && existing.error.status === 404 ? 'That chamber no longer exists.' : problemText(isApiError(existing.error) && !existing.error.isNetworkError ? existing.error.status : 0, isApiError(existing.error) ? existing.error.message : '')}</p>
		<a href="/dashboard/chambers" class="{BUTTON}">Back to the chambers</a>
	</div>
{:else}
	<div role="tablist" aria-label="Language of this content" data-language-tabs class="mb-5 inline-flex rounded-xl bg-surface p-1 shadow-[0_1px_2px_rgb(20_20_20/0.05)]">
		<button type="button" role="tab" data-language-tab="en" aria-selected={tab === 'en'} onclick={() => (tab = 'en')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', tab === 'en' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>English</button>
		<button type="button" role="tab" data-language-tab="bn" lang="bn" aria-selected={tab === 'bn'} onclick={() => (tab = 'bn')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', tab === 'bn' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>বাংলা (Bangla)</button>
	</div>

	<form data-chamber-form onsubmit={submit} novalidate class="flex flex-col gap-6">
		<div class="flex flex-col gap-6 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
			<div data-en-panel hidden={tab !== 'en'} class="flex flex-col gap-6">
				<label data-field data-key="name" class="flex flex-col gap-2">
					<span class={LABEL}>Chamber name *</span>
					<input data-input data-chamber-name bind:value={form.nameEn} autocomplete="off" aria-invalid={errors.nameEn ? 'true' : undefined} class={FIELD} />
					{#if errors.nameEn}<span data-error data-chamber-field-error="nameEn" role="alert" class="text-sm font-medium text-ink">{errors.nameEn}</span>{/if}
				</label>
				<label data-field data-key="address" class="flex flex-col gap-2">
					<span class={LABEL}>Address *</span>
					<input data-input data-chamber-address bind:value={form.addressEn} autocomplete="off" aria-invalid={errors.addressEn ? 'true' : undefined} class={FIELD} />
					{#if errors.addressEn}<span data-error data-chamber-field-error="addressEn" role="alert" class="text-sm font-medium text-ink">{errors.addressEn}</span>{/if}
				</label>
				<label data-field data-key="offlineFee" class="flex flex-col gap-2">
					<span class={LABEL}>Offline consultation fee *</span>
					<input data-input data-chamber-fee bind:value={form.fee} onblur={feeBlur} placeholder="৳800" autocomplete="off" aria-invalid={errors.fee ? 'true' : undefined} class={FIELD} />
					<span class={HINT}>In taka, for example ৳800. A dollar sign is changed to ৳.</span>
					{#if errors.fee}<span data-error data-chamber-field-error="fee" role="alert" class="text-sm font-medium text-ink">{errors.fee}</span>{/if}
				</label>
				<label data-field data-key="chargeType" class="flex flex-col gap-2">
					<span class={LABEL}>Hospital charge</span>
					<select data-input data-chamber-charge-type bind:value={form.chargeType} class="{FIELD} cursor-pointer">
						{#each CHARGE_TYPE_OPTIONS as option (option.value)}<option value={option.value}>{option.label}</option>{/each}
					</select>
					<span class={HINT}>What the hospital takes from each payment a compounder records. It is taken off automatically and never shown on the website.</span>
				</label>
				<!-- No charge: the amount is not asked. Fixed: taka for each patient. Percentage: a number with a % after it. -->
				{#if form.chargeType !== 'none'}
					<label data-field data-key="hospitalCharge" class="flex flex-col gap-2">
						<span class={LABEL}>{form.chargeType === 'percent' ? 'Hospital charge amount (%)' : 'Hospital charge amount'}</span>
						<span class="relative block">
							<input data-input data-chamber-charge-amount bind:value={form.hospitalCharge} placeholder={form.chargeType === 'percent' ? '20' : '200'} inputmode="decimal" autocomplete="off" aria-invalid={errors.hospitalCharge ? 'true' : undefined} class="{FIELD} {form.chargeType === 'percent' ? 'pr-10' : ''}" />
							{#if form.chargeType === 'percent'}<span data-chamber-charge-percent aria-hidden="true" class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-body text-[0.95rem] text-muted">%</span>{/if}
						</span>
						<span class={HINT}>{form.chargeType === 'percent' ? 'A number from 0 to 100, for example 20 (20% of each payment).' : 'The money the hospital takes for each patient, for example 200.'}</span>
						{#if errors.hospitalCharge}<span data-error data-chamber-field-error="hospitalCharge" role="alert" class="text-sm font-medium text-ink">{errors.hospitalCharge}</span>{/if}
					</label>
				{/if}

				<fieldset data-field data-key="schedule" class="m-0 flex flex-col gap-5 rounded-2xl border border-card-border/50 p-4 xs:p-5">
					<legend class="px-2 font-body text-sm font-medium text-ink">Weekly hours</legend>
					<fieldset data-field data-key="days" class="m-0 flex flex-col gap-3 rounded-2xl border border-card-border/50 p-4">
						<legend class="px-2 font-body text-sm font-medium text-ink">Open on</legend>
						{#each DAY_LABELS as day, index (day)}
							<label data-field data-key={day.toLowerCase()} class="flex cursor-pointer items-center gap-3 font-body text-sm text-ink">
								<input type="checkbox" data-input data-chamber-day={day.toLowerCase()} bind:checked={form.days[index]} class="size-4 cursor-pointer accent-brand" />
								{day}
							</label>
						{/each}
						{#if errors.days}<span data-error data-chamber-field-error="days" role="alert" class="text-sm font-medium text-ink">{errors.days}</span>{/if}
					</fieldset>
					<label data-field data-key="from" class="flex flex-col gap-2">
						<span class={LABEL}>Opens at *</span>
						<input type="time" data-input data-chamber-opens bind:value={form.opensAt} aria-invalid={errors.opensAt ? 'true' : undefined} class={FIELD} />
						{#if errors.opensAt}<span data-error data-chamber-field-error="opensAt" role="alert" class="text-sm font-medium text-ink">{errors.opensAt}</span>{/if}
					</label>
					<label data-field data-key="to" class="flex flex-col gap-2">
						<span class={LABEL}>Closes at *</span>
						<input type="time" data-input data-chamber-closes bind:value={form.closesAt} aria-invalid={errors.closesAt ? 'true' : undefined} class={FIELD} />
						{#if errors.closesAt}<span data-error data-chamber-field-error="closesAt" role="alert" class="text-sm font-medium text-ink">{errors.closesAt}</span>{/if}
					</label>
				</fieldset>

				<div data-field data-key="image" class="flex flex-col gap-2">
					<span class={LABEL}>Photo of the chamber</span>
					<div class="flex flex-wrap items-center gap-4 rounded-2xl border border-card-border/50 p-3">
						<div class="grid h-24 w-36 shrink-0 place-items-center overflow-hidden rounded-xl bg-mist text-xs text-muted">
							{#if shownPicture}<img data-chamber-photo src={shownPicture} alt="" class="size-full object-cover" />{:else}No picture yet{/if}
						</div>
						<div class="flex min-w-0 flex-1 flex-col gap-1">
							<span class="font-body text-sm font-medium text-ink">{shownPicture ? 'Change the picture' : 'Add a picture'}</span>
							<span class={HINT}>JPG, PNG or WebP.</span>
							{#if picture}<span data-chamber-photo-name class={HINT}>{picture.name}</span>{/if}
						</div>
						<input bind:this={fileInput} type="file" data-image-file data-chamber-file accept="image/jpeg,image/png,image/webp" class="sr-only" tabindex="-1" onchange={(event) => choosePicture(event.currentTarget.files?.[0])} />
						<div class="flex flex-wrap gap-2">
							<button type="button" data-chamber-upload onclick={() => fileInput?.click()} class={PRIMARY}>Upload photo</button>
							{#if shownPicture}<button type="button" data-chamber-remove-photo disabled={removing} onclick={removePhoto} class={BUTTON}>{removing ? 'Removing...' : 'Remove photo'}</button>{/if}
						</div>
					</div>
					<span class={HINT}>Optional. Shown on the chamber card on the About and booking pages.</span>
					{#if notice}<span data-chamber-notice role="alert" class="text-sm font-medium text-ink">{notice}</span>{/if}
				</div>
			</div>

			<div data-bn-panel hidden={tab !== 'bn'} class="flex flex-col gap-6" lang="bn">
				<p data-bangla-note class="m-0 rounded-xl bg-mist px-4 py-3 font-body text-sm text-brand" lang="en">The Bangla name is needed (the website shows it on the Bangla pages). The Bangla address is optional: without it the English address is shown.</p>
				<label class="flex flex-col gap-2">
					<span class={LABEL}>চেম্বারের নাম *</span>
					<span class={HINT} lang="en">English: {form.nameEn || '-'}</span>
					<input data-chamber-name-bn bind:value={form.nameBn} autocomplete="off" aria-invalid={errors.nameBn ? 'true' : undefined} class={FIELD} />
					{#if errors.nameBn}<span data-chamber-field-error="nameBn" role="alert" lang="en" class="text-sm font-medium text-ink">{errors.nameBn}</span>{/if}
				</label>
				<label class="flex flex-col gap-2">
					<span class={LABEL}>ঠিকানা</span>
					<span class={HINT} lang="en">English: {form.addressEn || '-'}</span>
					<input data-chamber-address-bn bind:value={form.addressBn} autocomplete="off" class={FIELD} />
				</label>
			</div>
		</div>

		<div class="flex flex-wrap gap-3">
			<a href="/dashboard/chambers" data-chamber-cancel class={BUTTON}>Cancel</a>
			<button type="submit" data-save data-chamber-save disabled={save.isPending} class={PRIMARY}>{save.isPending ? 'Saving...' : id ? 'Save changes' : 'Add chamber'}</button>
		</div>
	</form>
{/if}
