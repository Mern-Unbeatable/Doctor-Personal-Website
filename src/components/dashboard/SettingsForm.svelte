<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { SETTINGS_KEY, createSettings, getSettings, updateSettings } from '../../lib/api/api';
	import { setBackendUrl, type SettingsRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { WEEKDAY_KEYS } from '../../lib/chambers/schedule';
	import {
		SETTINGS_SECTIONS,
		changesFor,
		emptyHoursRow,
		emptySettingsForm,
		emptyTimingRow,
		formFromSettings,
		fullBody,
		settingsProblemText,
		validateSettings,
		type SettingsErrors,
		type SettingsForm,
		type SettingsSection,
	} from '../../lib/settings/form';

	/** The clinic settings kept by the backend: contact details, opening hours, the appointment table and the online hours. */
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
	const TITLES: Record<SettingsSection, string> = { contact: 'Contact details', hours: 'Opening hours', timing: 'Appointment timing', online: 'Online video consultation' };
	const DESCRIPTIONS: Record<SettingsSection, string> = {
		contact: 'The email, phone number and address shown on the contact page and in the footer.',
		hours: 'The days and hours listed on the contact page.',
		timing: 'The table of days, places and times on the booking page.',
		online: 'The days and hours patients can book a video call. The fee comes from the online plans on the Fees page.',
	};

	const asked = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search);
	const askedSection = asked.get('section');
	let language = $state<'en' | 'bn'>(asked.get('lang') === 'bn' ? 'bn' : 'en');
	let section = $state<SettingsSection | 'social'>(askedSection === 'social' || askedSection === 'hours' || askedSection === 'timing' || askedSection === 'online' || askedSection === 'contact' ? askedSection : 'contact');

	/** Keeps the open tab in the address, so a save that reloads the page comes back to this tab. */
	function rememberPlace(nextSection: SettingsSection | 'social' = section, nextLanguage: 'en' | 'bn' = language) {
		section = nextSection;
		language = nextLanguage;
		const params = new URLSearchParams(window.location.search);
		params.set('section', nextSection);
		if (nextLanguage === 'bn') params.set('lang', 'bn');
		else params.delete('lang');
		if (nextSection !== 'social') params.delete('tab');
		const query = params.toString();
		history.replaceState(null, '', query ? `${location.pathname}?${query}` : location.pathname);
	}
	let form = $state<SettingsForm>(emptySettingsForm());
	let errors = $state<SettingsErrors>({});
	let loaded = $state(false);
	/** The saved settings; null until the first save (then every part is asked for at once). */
	let saved = $state<SettingsRecord | null>(null);

	const query = createQuery(() => ({ queryKey: SETTINGS_KEY, queryFn: getSettings, staleTime: 0 }), client);

	// The saved settings arrive from the backend: the form takes them once.
	$effect(() => {
		if (!query.isSuccess || loaded) return;
		const record = query.data;
		untrack(() => {
			loaded = true;
			saved = record;
			if (record) form = formFromSettings(record);
		});
	});

	const first = $derived(saved === null);
	const shown = (part: SettingsSection) => first || section === part;
	const onSocial = $derived(!first && section === 'social');
	/** The part the Save button saves (the social links have their own form). */
	const current = $derived<SettingsSection>(section === 'social' ? 'contact' : section);

	// The social links are a form of their own on this page (saved as socialLinks): they open from this tab row too.
	$effect(() => {
		const social = document.querySelector<HTMLElement>('[data-social-links]');
		if (social) social.style.display = !first && section !== 'social' ? 'none' : '';
	});
	const dayLabel = (key: string) => key[0]!.toUpperCase() + key.slice(1);

	const save = createMutation(
		() => ({
			mutationFn: async () => {
				if (saved) return updateSettings(changesFor(current, form));
				return createSettings(fullBody(form));
			},
		}),
		client,
	);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (save.isPending || readOnly || !loaded) return;
		const parts = first ? SETTINGS_SECTIONS : [current];
		errors = Object.assign({}, ...parts.map((part) => validateSettings(part, form)));
		const bad = SETTINGS_SECTIONS.find((part) => parts.includes(part) && Object.keys(validateSettings(part, form)).length > 0);
		if (bad) {
			rememberPlace(bad);
			return;
		}
		try {
			const record = await save.mutateAsync();
			saved = record;
			form = formFromSettings(record);
			await client().invalidateQueries({ queryKey: SETTINGS_KEY });
			rememberPlace(section);
			toast('Settings saved', 'success');
		} catch (error) {
			toast('Settings not saved', 'error', settingsProblemText(isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0, isApiError(error) ? error.message : ''));
		}
	}
</script>

{#if query.isPending}
	<p data-settings-loading class="m-0 font-body text-sm text-muted">Loading the settings...</p>
{:else if query.isError}
	<div data-settings-error role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
		<p class="m-0 font-body text-sm font-medium text-ink">{settingsProblemText(isApiError(query.error) && !query.error.isNetworkError ? query.error.status : 0, isApiError(query.error) ? query.error.message : '')}</p>
		<button type="button" class={BUTTON} onclick={() => query.refetch()}>Try again</button>
	</div>
{:else}
	<div class="flex flex-col gap-4">
		{#if first}
			<p data-settings-first class="m-0 rounded-2xl bg-mist px-5 py-4 font-body text-sm text-brand">No settings are saved yet. Fill in every part below and save once; after that you can change each part on its own.</p>
		{:else}
			<div role="tablist" aria-label="Settings section" data-settings-sections class="flex flex-wrap gap-2">
				{#each SETTINGS_SECTIONS as part (part)}
					<button type="button" role="tab" data-settings-section-tab={part} aria-selected={section === part} onclick={() => rememberPlace(part)} class={['cursor-pointer rounded-lg border px-4 py-2 text-sm transition', section === part ? 'border-brand bg-brand font-medium text-surface' : 'border-card-border bg-transparent text-ink hover:bg-mist/60']}>{TITLES[part]}</button>
				{/each}
				<button type="button" role="tab" data-settings-section-tab="social" aria-selected={section === 'social'} onclick={() => rememberPlace('social')} class={['cursor-pointer rounded-lg border px-4 py-2 text-sm transition', section === 'social' ? 'border-brand bg-brand font-medium text-surface' : 'border-card-border bg-transparent text-ink hover:bg-mist/60']}>Social links</button>
			</div>
		{/if}

		{#if !onSocial}
		<div role="tablist" aria-label="Language of this content" data-language-tabs class="inline-flex w-fit rounded-xl bg-surface p-1 shadow-[0_1px_2px_rgb(20_20_20/0.05)]">
			<button type="button" role="tab" data-language-tab="en" aria-selected={language === 'en'} onclick={() => rememberPlace(section, 'en')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', language === 'en' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>English</button>
			<button type="button" role="tab" data-language-tab="bn" lang="bn" aria-selected={language === 'bn'} onclick={() => rememberPlace(section, 'bn')} class={['cursor-pointer rounded-lg border-0 px-4 py-2 text-sm transition', language === 'bn' ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60']}>বাংলা (Bangla)</button>
		</div>

		{/if}

		{#if language === 'bn' && !onSocial}
			<p data-bangla-note class="m-0 rounded-xl bg-mist px-4 py-3 font-body text-sm text-brand">Write the Bangla version of the address, opening hours and appointment table. The phone number, email and online hours are the same in both languages. Anything you leave empty appears in English on the Bangla website.</p>
		{/if}

		<form data-settings-form onsubmit={submit} novalidate style:display={onSocial ? 'none' : undefined} class="flex flex-col gap-6">
			{#if shown('contact')}
				<section data-settings-part="contact" class="flex flex-col gap-5 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
					<header class="flex flex-col gap-1"><h2 class="m-0 font-display text-lg font-semibold text-ink">{TITLES.contact}</h2><p class={HINT + ' m-0'}>{DESCRIPTIONS.contact}</p></header>
					{#if language === 'en'}
						<label class="flex flex-col gap-2">
							<span class={LABEL}>Clinic email *</span>
							<input data-settings-email type="email" bind:value={form.email} disabled={readOnly} autocomplete="off" aria-invalid={errors.email ? 'true' : undefined} class={FIELD} />
							{#if errors.email}<span data-settings-field-error="email" role="alert" class="text-sm font-medium text-ink">{errors.email}</span>{/if}
						</label>
						<label class="flex flex-col gap-2">
							<span class={LABEL}>Clinic phone *</span>
							<input data-settings-phone bind:value={form.phone} disabled={readOnly} autocomplete="off" aria-invalid={errors.phone ? 'true' : undefined} class={FIELD} />
							{#if errors.phone}<span data-settings-field-error="phone" role="alert" class="text-sm font-medium text-ink">{errors.phone}</span>{/if}
						</label>
						<label class="flex flex-col gap-2">
							<span class={LABEL}>Address *</span>
							<textarea data-settings-address bind:value={form.addressEn} disabled={readOnly} rows="3" aria-invalid={errors.addressEn ? 'true' : undefined} class="{FIELD} resize-y"></textarea>
							<span class={HINT}>One item per line.</span>
							{#if errors.addressEn}<span data-settings-field-error="addressEn" role="alert" class="text-sm font-medium text-ink">{errors.addressEn}</span>{/if}
						</label>
					{:else}
						<label class="flex flex-col gap-2" lang="bn">
							<span class={LABEL}>ঠিকানা</span>
							<span class={HINT} lang="en">Each Bangla line translates the English line at the same place. English: {form.addressEn.replace(/\n/g, ' | ') || '-'}</span>
							<textarea data-settings-address-bn bind:value={form.addressBn} disabled={readOnly} rows="3" aria-invalid={errors.addressBn ? 'true' : undefined} class="{FIELD} resize-y"></textarea>
							{#if errors.addressBn}<span data-settings-field-error="addressBn" role="alert" lang="en" class="text-sm font-medium text-ink">{errors.addressBn}</span>{/if}
						</label>
					{/if}
				</section>
			{/if}

			{#if shown('hours')}
				<section data-settings-part="hours" class="flex flex-col gap-5 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
					<header class="flex flex-col gap-1"><h2 class="m-0 font-display text-lg font-semibold text-ink">{TITLES.hours}</h2><p class={HINT + ' m-0'}>{DESCRIPTIONS.hours}</p></header>
					{#each form.hours as row, index (index)}
						<div data-settings-hours-row class="flex flex-col gap-3 rounded-2xl border border-card-border/40 p-4">
							{#if language === 'en'}
								<label class="flex flex-col gap-1.5"><span class={LABEL}>Days *</span><input data-settings-hours-days bind:value={row.daysEn} disabled={readOnly} placeholder="Monday-Friday" class={FIELD} /></label>
								<label class="flex flex-col gap-1.5"><span class={LABEL}>Hours *</span><input data-settings-hours-hours bind:value={row.hoursEn} disabled={readOnly} placeholder="11AM-7PM" class={FIELD} /></label>
								{#if !readOnly}<button type="button" data-settings-remove-hours class="{BUTTON} w-fit" onclick={() => form.hours.splice(index, 1)}>Remove row</button>{/if}
							{:else}
								<label class="flex flex-col gap-1.5" lang="bn"><span class={LABEL}>দিন</span><span class={HINT} lang="en">English: {row.daysEn || '-'}</span><input data-settings-hours-days-bn bind:value={row.daysBn} disabled={readOnly} class={FIELD} /></label>
								<label class="flex flex-col gap-1.5" lang="bn"><span class={LABEL}>সময়</span><span class={HINT} lang="en">English: {row.hoursEn || '-'}</span><input data-settings-hours-hours-bn bind:value={row.hoursBn} disabled={readOnly} class={FIELD} /></label>
							{/if}
							{#if errors[`hours.${index}`]}<span data-settings-field-error={`hours.${index}`} role="alert" lang="en" class="text-sm font-medium text-ink">{errors[`hours.${index}`]}</span>{/if}
						</div>
					{/each}
					{#if language === 'en' && !readOnly}<button type="button" data-settings-add-hours class="{BUTTON} w-fit" onclick={() => form.hours.push(emptyHoursRow())}>Add a row</button>{/if}
				</section>
			{/if}

			{#if shown('timing')}
				<section data-settings-part="timing" class="flex flex-col gap-5 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
					<header class="flex flex-col gap-1"><h2 class="m-0 font-display text-lg font-semibold text-ink">{TITLES.timing}</h2><p class={HINT + ' m-0'}>{DESCRIPTIONS.timing}</p></header>
					{#each form.timings as row, index (index)}
						<div data-settings-timing-row class="flex flex-col gap-3 rounded-2xl border border-card-border/40 p-4">
							{#if language === 'en'}
								<label class="flex flex-col gap-1.5"><span class={LABEL}>Days *</span><input data-settings-timing-days bind:value={row.daysEn} disabled={readOnly} class={FIELD} /></label>
								<label class="flex flex-col gap-1.5"><span class={LABEL}>Place *</span><input data-settings-timing-place bind:value={row.placeEn} disabled={readOnly} class={FIELD} /></label>
								<label class="flex flex-col gap-1.5"><span class={LABEL}>Timing *</span><input data-settings-timing-timing bind:value={row.timingEn} disabled={readOnly} class={FIELD} /></label>
								{#if !readOnly}<button type="button" data-settings-remove-timing class="{BUTTON} w-fit" onclick={() => form.timings.splice(index, 1)}>Remove row</button>{/if}
							{:else}
								<label class="flex flex-col gap-1.5" lang="bn"><span class={LABEL}>দিন</span><span class={HINT} lang="en">English: {row.daysEn || '-'}</span><input data-settings-timing-days-bn bind:value={row.daysBn} disabled={readOnly} class={FIELD} /></label>
								<label class="flex flex-col gap-1.5" lang="bn"><span class={LABEL}>স্থান</span><span class={HINT} lang="en">English: {row.placeEn || '-'}</span><input data-settings-timing-place-bn bind:value={row.placeBn} disabled={readOnly} class={FIELD} /></label>
								<label class="flex flex-col gap-1.5" lang="bn"><span class={LABEL}>সময়</span><span class={HINT} lang="en">English: {row.timingEn || '-'}</span><input data-settings-timing-timing-bn bind:value={row.timingBn} disabled={readOnly} class={FIELD} /></label>
							{/if}
							{#if errors[`timing.${index}`]}<span data-settings-field-error={`timing.${index}`} role="alert" lang="en" class="text-sm font-medium text-ink">{errors[`timing.${index}`]}</span>{/if}
						</div>
					{/each}
					{#if language === 'en' && !readOnly}<button type="button" data-settings-add-timing class="{BUTTON} w-fit" onclick={() => form.timings.push(emptyTimingRow())}>Add a row</button>{/if}
				</section>
			{/if}

			{#if shown('online')}
				<section data-settings-part="online" class="flex flex-col gap-5 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
					<header class="flex flex-col gap-1"><h2 class="m-0 font-display text-lg font-semibold text-ink">{TITLES.online}</h2><p class={HINT + ' m-0'}>{DESCRIPTIONS.online}</p></header>
					<fieldset class="m-0 flex flex-col gap-2 border-0 p-0">
						<legend class={LABEL}>Open on</legend>
						<div class="flex flex-wrap gap-x-5 gap-y-2">
							{#each WEEKDAY_KEYS as day (day)}
								<label class="flex items-center gap-2 font-body text-sm text-ink"><input type="checkbox" data-settings-day={day} bind:checked={form.online.days[day]} disabled={readOnly} class="size-4 accent-(--color-brand)" />{dayLabel(day)}</label>
							{/each}
						</div>
						{#if errors['online.days']}<span data-settings-field-error="online.days" role="alert" class="text-sm font-medium text-ink">{errors['online.days']}</span>{/if}
					</fieldset>
					<div class="grid gap-4 sm:grid-cols-2">
						<label class="flex flex-col gap-2"><span class={LABEL}>Opens at *</span><input data-settings-from type="time" bind:value={form.online.from} disabled={readOnly} aria-invalid={errors['online.from'] ? 'true' : undefined} class={FIELD} />{#if errors['online.from']}<span data-settings-field-error="online.from" role="alert" class="text-sm font-medium text-ink">{errors['online.from']}</span>{/if}</label>
						<label class="flex flex-col gap-2"><span class={LABEL}>Closes at *</span><input data-settings-to type="time" bind:value={form.online.to} disabled={readOnly} aria-invalid={errors['online.to'] ? 'true' : undefined} class={FIELD} />{#if errors['online.to']}<span data-settings-field-error="online.to" role="alert" class="text-sm font-medium text-ink">{errors['online.to']}</span>{/if}</label>
					</div>
				</section>
			{/if}

			{#if !readOnly}
				<div class="flex flex-wrap gap-3">
					<button type="submit" data-save data-settings-save disabled={save.isPending} class={PRIMARY}>{save.isPending ? 'Saving...' : first ? 'Save settings' : `Save ${TITLES[current].toLowerCase()}`}</button>
				</div>
			{/if}
		</form>
	</div>
{/if}
