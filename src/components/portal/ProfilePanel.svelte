<script lang="ts">
	import { HeartPulse, Phone, UserRound } from '@lucide/svelte';
	import { fillTemplate, formatNumber } from '../../lib/auth-ui/format';
	import type { Locale } from '../../lib/i18n/locale';
	import { loadPhoto } from '../../lib/portal/photo';
	import { BLOOD_GROUPS, filledCount, GENDERS, PROFILE_FIELD_COUNT, profileProblem, type PatientProfile } from '../../lib/portal/profile';
	import type { PortalText } from '../../lib/portal/text';
	import { showToast } from '../../lib/ui/toast';

	interface Props {
		text: PortalText;
		locale: Locale;
		phone: string;
		/** What is saved. */
		profile: PatientProfile;
		/** True while this page is open, so the picture is read again after it was changed in the sidebar. */
		visible: boolean;
		onSave: (profile: PatientProfile) => void;
	}

	let { text, locale, phone, profile, visible, onSave }: Props = $props();

	const FIELD =
		'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition placeholder:text-muted hover:border-brand/50 focus:border-brand focus:ring-2 focus:ring-brand/20';
	const LABEL = 'flex min-w-0 flex-col gap-1.5';
	const LABEL_TEXT = 'font-body text-sm font-medium text-ink';
	const CARD = 'flex min-w-0 flex-col gap-5 rounded-2xl border border-card-border/40 bg-surface/80 p-5 xs:p-6';
	const HEAD = 'flex items-center gap-3 border-b border-card-border/40 pb-4';
	const HEAD_ICON = 'grid size-9 shrink-0 place-items-center rounded-lg bg-mist text-brand';
	const PERCENT = 100;

	function trimmed(value: PatientProfile): PatientProfile {
		return Object.fromEntries(Object.entries(value).map(([key, field]) => [key, String(field).trim()])) as unknown as PatientProfile;
	}

	let draft = $state<PatientProfile>({ ...profile });
	let error = $state('');
	let photo = $state<string | null>(null);
	/** True while the buttons float: the end of the form is not on screen yet. */
	let stuck = $state(false);
	let sentinel: HTMLElement | undefined = $state();

	$effect(() => {
		if (visible) photo = loadPhoto(localStorage, phone);
	});

	$effect(() => {
		if (!sentinel || !('IntersectionObserver' in window)) return;
		const observer = new IntersectionObserver(([entry]) => (stuck = !entry?.isIntersecting), { threshold: 0 });
		observer.observe(sentinel);
		return () => observer.disconnect();
	});

	const dirty = $derived(JSON.stringify(trimmed(draft)) !== JSON.stringify(profile));
	const done = $derived(filledCount(trimmed(draft)));
	const percent = $derived(Math.round((done / PROFILE_FIELD_COUNT) * PERCENT));
	const initial = $derived(draft.fullName.trim().charAt(0).toUpperCase());
	const completeText = $derived(fillTemplate(text['profile.complete'], { done: formatNumber(done, locale), total: formatNumber(PROFILE_FIELD_COUNT, locale) }));

	function save(event: SubmitEvent) {
		event.preventDefault();
		const next = trimmed(draft);
		const problem = profileProblem(next, new Date());
		if (problem) {
			error = text[`profile.error.${problem}`];
			return;
		}
		error = '';
		draft = next;
		onSave(next);
		showToast(text['profile.saved']);
	}

	function undo() {
		draft = { ...profile };
		error = '';
	}
</script>

<div data-profile class="flex min-w-0 flex-col gap-5">
	<div class="grid min-w-0 overflow-hidden rounded-2xl border border-card-border/40 bg-surface/80 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
		<div class="flex min-w-0 items-center gap-4 border-b border-card-border/40 p-5 md:border-b-0 md:border-r xs:p-6">
			<span data-profile-avatar class="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-mist text-brand">
				{#if photo}
					<img src={photo} alt="" class="size-full object-cover" />
				{:else if initial}
					<span class="font-display text-2xl font-semibold">{initial}</span>
				{:else}
					<svg viewBox="0 0 24 24" class="size-7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4 20a8 8 0 0 1 16 0"></path></svg>
				{/if}
			</span>
			<div class="flex min-w-0 flex-col gap-0.5">
				<h2 data-profile-name class="m-0 wrap-break-word font-display text-lg font-semibold leading-tight text-ink">{profile.fullName || phone}</h2>
				{#if profile.fullName}<p class="m-0 font-body text-sm text-muted">{phone}</p>{/if}
				<p class="m-0 mt-1 font-body text-xs text-muted">{text['profile.photo.hint']}</p>
			</div>
		</div>
		<div class="flex min-w-0 flex-col justify-center gap-3 p-5 xs:p-6">
			<div class="flex items-baseline justify-between gap-3">
				<p data-profile-complete class="m-0 font-body text-sm font-medium text-ink">{completeText}</p>
				<span class="font-display text-2xl font-semibold tabular-nums text-brand">{formatNumber(percent, locale)}%</span>
			</div>
			<div role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent} aria-label={completeText} class="grid grid-cols-8 gap-1.5">
				{#each Array.from({ length: PROFILE_FIELD_COUNT }, (_, index) => index) as step (step)}
					<span data-profile-step data-done={step < done ? '' : undefined} class={['h-2 rounded-sm transition-colors duration-300', step < done ? 'bg-brand' : 'bg-mist']}></span>
				{/each}
			</div>
			<p class="m-0 font-body text-sm text-muted">{text['profile.intro']}</p>
		</div>
	</div>

	<form data-profile-form onsubmit={save} novalidate class="flex min-w-0 flex-col gap-5">
		<section class={CARD}>
			<div class={HEAD}><span class={HEAD_ICON}><UserRound class="size-[1.1rem]" aria-hidden="true" /></span><h3 class="m-0 font-display text-lg font-semibold text-ink">{text['profile.section.personal']}</h3></div>
			<div class="grid gap-5 md:grid-cols-2">
				<label class={LABEL}>
					<span class={LABEL_TEXT}>{text['profile.name']}</span>
					<input data-profile-field="fullName" bind:value={draft.fullName} autocomplete="name" maxlength="80" class={FIELD} />
				</label>
				<label class={LABEL}>
					<span class={LABEL_TEXT}>{text['profile.birth']}</span>
					<input data-profile-field="dateOfBirth" type="date" bind:value={draft.dateOfBirth} autocomplete="bday" class={FIELD} />
				</label>
				<label class={LABEL}>
					<span class={LABEL_TEXT}>{text['profile.gender']}</span>
					<select data-profile-field="gender" bind:value={draft.gender} class={FIELD}>
						<option value="">{text['profile.choose']}</option>
						{#each GENDERS as option (option)}
							<option value={option}>{text[`profile.gender.${option}`]}</option>
						{/each}
					</select>
				</label>
				<label class={LABEL}>
					<span class={LABEL_TEXT}>{text['profile.blood']}</span>
					<select data-profile-field="bloodGroup" bind:value={draft.bloodGroup} class={FIELD}>
						<option value="">{text['profile.choose']}</option>
						{#each BLOOD_GROUPS as option (option)}
							<option value={option}>{option}</option>
						{/each}
					</select>
				</label>
			</div>
		</section>

		<section class={CARD}>
			<div class={HEAD}><span class={HEAD_ICON}><Phone class="size-[1.1rem]" aria-hidden="true" /></span><h3 class="m-0 font-display text-lg font-semibold text-ink">{text['profile.section.contact']}</h3></div>
			<div class="grid gap-5 md:grid-cols-2">
				<label class={LABEL}>
					<span class={LABEL_TEXT}>{text['profile.phone']}</span>
					<input data-profile-phone value={phone} readonly aria-describedby="profile-phone-note" class="{FIELD} cursor-not-allowed bg-mist/40 text-muted" />
					<span id="profile-phone-note" class="font-body text-xs text-muted">{text['profile.phone.note']}</span>
				</label>
				<label class={LABEL}>
					<span class={LABEL_TEXT}>{text['profile.email']}</span>
					<input data-profile-field="email" type="email" inputmode="email" bind:value={draft.email} autocomplete="email" maxlength="120" class={FIELD} />
				</label>
				<label class="{LABEL} md:col-span-2">
					<span class={LABEL_TEXT}>{text['profile.address']}</span>
					<textarea data-profile-field="address" bind:value={draft.address} rows="2" maxlength="200" autocomplete="street-address" class={FIELD}></textarea>
				</label>
			</div>
		</section>

		<section class={CARD}>
			<div class={HEAD}><span class={HEAD_ICON}><HeartPulse class="size-[1.1rem]" aria-hidden="true" /></span><h3 class="m-0 font-display text-lg font-semibold text-ink">{text['profile.section.emergency']}</h3></div>
			<div class="grid gap-5 md:grid-cols-2">
				<label class={LABEL}>
					<span class={LABEL_TEXT}>{text['profile.emergency.name']}</span>
					<input data-profile-field="emergencyName" bind:value={draft.emergencyName} maxlength="80" class={FIELD} />
				</label>
				<label class={LABEL}>
					<span class={LABEL_TEXT}>{text['profile.emergency.phone']}</span>
					<input data-profile-field="emergencyPhone" type="tel" inputmode="tel" bind:value={draft.emergencyPhone} maxlength="20" class={FIELD} />
				</label>
			</div>
		</section>

		{#if error}<p data-profile-error role="alert" class="m-0 font-body text-sm font-medium text-ink">{error}</p>{/if}
		{#if dirty && !error}<p data-profile-unsaved class="m-0 font-body text-sm text-muted">{text['profile.unsaved']}</p>{/if}
		<!-- Like the doctor dashboard: the buttons float at the bottom while the form is long, and rest in place at the end. -->
		<div data-form-actions data-stuck={stuck ? '' : undefined} class="group pointer-events-none sticky bottom-4 z-10 flex justify-end">
			<div class="pointer-events-auto flex items-center gap-3 rounded-2xl p-2 transition-[background-color,box-shadow] duration-200 group-data-stuck:bg-surface group-data-stuck:shadow-[0_8px_28px_rgb(20_20_20/0.16)]">
				<button type="button" data-profile-reset disabled={!dirty} onclick={undo} class="cursor-pointer rounded-lg border border-card-border bg-transparent px-5 py-2.5 font-body text-sm font-medium text-brand transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-50">{text['profile.reset']}</button>
				<button type="submit" data-profile-save class="cursor-pointer rounded-lg border-0 bg-brand px-6 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature">{text['profile.save']}</button>
			</div>
		</div>
		<div bind:this={sentinel} aria-hidden="true" class="-mt-5 h-px"></div>
	</form>
</div>
