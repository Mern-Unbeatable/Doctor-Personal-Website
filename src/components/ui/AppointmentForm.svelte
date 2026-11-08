<script lang="ts">
	import { Calendar, ChevronDown } from '@lucide/svelte';
	import ArrowUpRight from './ArrowUpRight.svelte';
	import { CONTACT_FORM, CONTACT_SERVICE_OPTIONS, CONTACT_SUPPORT } from '../../lib/contact/content';
	import {
		buildAppointmentMailto,
		validateAppointment,
		type AppointmentErrors,
		type AppointmentRequest,
	} from '../../lib/contact/appointment';
	import { FORM_FIELD_CLASS } from '../../lib/ui/classes';

	interface Props {
		/** Prefix for element ids so several forms can coexist on one page. */
		idPrefix: string;
	}

	let { idPrefix }: Props = $props();

	let dateFocused = $state(false);
	let errors = $state<AppointmentErrors>({});
	let sent = $state(false);

	function onsubmit(event: SubmitEvent) {
		event.preventDefault();
		const data = new FormData(event.currentTarget as HTMLFormElement);
		const request = Object.fromEntries(
			(['name', 'email', 'date', 'service', 'message'] as const).map((key) => [
				key,
				String(data.get(key) ?? ''),
			]),
		) as AppointmentRequest;

		errors = validateAppointment(request);
		sent = false;
		if (Object.keys(errors).length > 0) return;

		window.location.href = buildAppointmentMailto(CONTACT_SUPPORT.email.value, request);
		sent = true;
	}

	const dateClass =
		'appearance-none pr-12 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0';
</script>

<!-- Without JS the browser falls back to a plain mailto submission. -->
<form
	class="flex min-h-0 flex-1 flex-col gap-6"
	action="mailto:{CONTACT_SUPPORT.email.value}"
	method="post"
	enctype="text/plain"
	novalidate
	{onsubmit}
>
	<label class="sr-only" for="{idPrefix}-name">{CONTACT_FORM.namePlaceholder}</label>
	<input
		id="{idPrefix}-name"
		name="name"
		type="text"
		autocomplete="name"
		required
		aria-invalid={errors.name ? 'true' : undefined}
		aria-describedby={errors.name ? `${idPrefix}-name-error` : undefined}
		placeholder={CONTACT_FORM.namePlaceholder}
		class={FORM_FIELD_CLASS}
	/>
	{#if errors.name}
		<p id="{idPrefix}-name-error" class="m-0 text-sm text-white" role="alert">{errors.name}</p>
	{/if}

	<label class="sr-only" for="{idPrefix}-email">{CONTACT_FORM.emailPlaceholder}</label>
	<input
		id="{idPrefix}-email"
		name="email"
		type="email"
		autocomplete="email"
		required
		aria-invalid={errors.email ? 'true' : undefined}
		aria-describedby={errors.email ? `${idPrefix}-email-error` : undefined}
		placeholder={CONTACT_FORM.emailPlaceholder}
		class={FORM_FIELD_CLASS}
	/>
	{#if errors.email}
		<p id="{idPrefix}-email-error" class="m-0 text-sm text-white" role="alert">{errors.email}</p>
	{/if}

	<div class="relative shrink-0">
		<label class="sr-only" for="{idPrefix}-date">{CONTACT_FORM.datePlaceholder}</label>
		<input
			id="{idPrefix}-date"
			name="date"
			type={dateFocused ? 'date' : 'text'}
			placeholder={CONTACT_FORM.datePlaceholder}
			onfocus={() => (dateFocused = true)}
			onblur={(e) => {
				if (!e.currentTarget.value) dateFocused = false;
			}}
			class="{FORM_FIELD_CLASS} {dateClass}"
		/>
		<span class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/80" aria-hidden="true">
			<Calendar class="size-5" strokeWidth={1.75} />
		</span>
	</div>

	<div class="relative shrink-0">
		<label class="sr-only" for="{idPrefix}-service">{CONTACT_FORM.servicePlaceholder}</label>
		<select
			id="{idPrefix}-service"
			name="service"
			required
			aria-invalid={errors.service ? 'true' : undefined}
			aria-describedby={errors.service ? `${idPrefix}-service-error` : undefined}
			class="{FORM_FIELD_CLASS} appearance-none pr-12"
		>
			<option value="" disabled selected class="bg-feature text-ink">
				{CONTACT_FORM.servicePlaceholder}
			</option>
			{#each CONTACT_SERVICE_OPTIONS as option}
				<option value={option} class="bg-feature text-ink">{option}</option>
			{/each}
		</select>
		<span class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/80" aria-hidden="true">
			<ChevronDown class="size-5" strokeWidth={1.75} />
		</span>
	</div>
	{#if errors.service}
		<p id="{idPrefix}-service-error" class="m-0 text-sm text-white" role="alert">{errors.service}</p>
	{/if}

	<label class="sr-only" for="{idPrefix}-message">{CONTACT_FORM.messagePlaceholder}</label>
	<textarea
		id="{idPrefix}-message"
		name="message"
		rows="4"
		placeholder={CONTACT_FORM.messagePlaceholder}
		class="{FORM_FIELD_CLASS} min-h-32 flex-1 resize-none"
	></textarea>

	<button
		type="submit"
		class="mt-1.5 inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 font-body text-base font-normal text-white transition hover:bg-brand/85"
	>
		{CONTACT_FORM.submitLabel}
		<ArrowUpRight class="size-4" />
	</button>

	<!-- Screen-reader live region stays in the DOM; the visible note only appears once sent. -->
	<p class="sr-only" role="status" aria-live="polite">{sent ? CONTACT_FORM.sentNotice : ''}</p>
	{#if sent}
		<p class="m-0 text-sm text-white" aria-hidden="true">{CONTACT_FORM.sentNotice}</p>
	{/if}
</form>
