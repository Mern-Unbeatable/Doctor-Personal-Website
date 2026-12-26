<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { APPOINTMENT_KEY, createAppointment, getAppointment, getSlots, listChambers, listServices, queryKeys, updateAppointment } from '../../lib/api/api';
	import { setBackendUrl, type AppointmentRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { clockToApiTime } from '../../lib/appointments/convert';
	import { KEEP_SERVICE_ID, appointmentProblemText, bodyFromForm, changesFromForm, emptyAppointmentForm, formFromAppointment, validateAppointmentForm, type AppointmentForm, type AppointmentFormErrors } from '../../lib/appointments/form';

	/** Add or change an appointment, using the fields the dashboard already shows. */
	interface Props {
		backendUrl: string;
		id: string | null;
	}

	let { backendUrl, id }: Props = $props();
	setBackendUrl(untrack(() => backendUrl));

	const client = () => getQueryClient();
	const FLASH_KEY = 'dr-flash';
	const FIELD = 'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-3 font-body text-[0.95rem] text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20';
	const LABEL = 'font-body text-sm font-medium text-ink';
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-5 py-2.5 font-body text-sm font-medium text-ink no-underline transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-50';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';
	const STATUSES = [
		{ value: 'pending', label: 'Pending' },
		{ value: 'confirmed', label: 'Confirmed' },
		{ value: 'completed', label: 'Completed' },
		{ value: 'cancelled', label: 'Cancelled' },
	] as const;

	let form = $state<AppointmentForm>(emptyAppointmentForm());
	let errors = $state<AppointmentFormErrors>({});
	let loaded = $state<AppointmentRecord | null>(null);

	const existing = createQuery(() => ({ queryKey: queryKeys.appointment(id ?? 'new'), queryFn: () => getAppointment(id!), enabled: id !== null, staleTime: 0 }), client);
	const services = createQuery(() => ({ queryKey: queryKeys.services(), queryFn: listServices, staleTime: 60_000 }), client);
	const chambers = createQuery(() => ({ queryKey: queryKeys.chambers(), queryFn: listChambers, staleTime: 60_000 }), client);

	const slotChamber = $derived(form.chamberId || '');
	const slotDate = $derived(/^\d{4}-\d{2}-\d{2}$/.test(form.date) ? form.date : '');
	const slots = createQuery(
		() => ({ queryKey: queryKeys.slots(slotChamber, slotDate), queryFn: () => getSlots(slotChamber, slotDate), enabled: Boolean(slotChamber && slotDate), staleTime: 0 }),
		client,
	);
	// The appointment being edited keeps its own time, which the slots answer lists as taken.
	const ownTime = $derived(loaded && (loaded.chamberId || 'online') === form.chamberId && loaded.appointmentDate === form.date ? (loaded.appointmentTime ?? '') : '');
	const timeChoices = $derived.by(() => {
		const choices = (slots.data?.slots ?? []).filter((slot) => slot.time && (slot.available !== false || slot.time === ownTime)).map((slot) => ({ time: slot.time, label: slot.timeText || slot.time }));
		if (ownTime && !choices.some((choice) => choice.time === ownTime)) choices.unshift({ time: ownTime, label: loaded?.appointmentTimeText || clockToApiTime(ownTime) });
		return choices;
	});
	const timeHint = $derived(
		!slotChamber ? 'Choose a chamber and a date to see the free times.'
		: !slotDate ? 'Choose a date to see the free times.'
		: slots.isPending ? 'Loading the free times...'
		: slots.isError ? 'The free times could not be loaded. Please try again.'
		: timeChoices.length === 0 ? 'No free times on this day. Choose another date.'
		: 'Every appointment is 10 minutes. Only free times are shown.',
	);

	$effect(() => {
		if (!slots.data || !form.time) return;
		if (!timeChoices.some((choice) => choice.time === form.time)) untrack(() => (form.time = ''));
	});

	$effect(() => {
		const record = existing.data;
		if (!record || loaded) return;
		untrack(() => {
			loaded = record;
			form = formFromAppointment(record);
		});
	});

	const save = createMutation(
		() => ({
			mutationFn: async () => {
				if (id && loaded) return updateAppointment(id, changesFromForm(loaded, form));
				return createAppointment(bodyFromForm(form));
			},
		}),
		client,
	);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (save.isPending || (id && !loaded)) return;
		errors = validateAppointmentForm(form);
		if (Object.keys(errors).length > 0) return;
		try {
			const unchanged = id && loaded && Object.keys(changesFromForm(loaded, form)).length === 0;
			if (!unchanged) await save.mutateAsync();
			await client().invalidateQueries({ queryKey: APPOINTMENT_KEY });
			sessionStorage.setItem(FLASH_KEY, id ? 'Appointment saved.' : 'Appointment added.');
			window.location.assign('/dashboard/appointments');
		} catch (error) {
			const status = isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0;
			toast(id ? 'Appointment not saved' : 'Appointment not added', 'error', appointmentProblemText(status));
		}
	}
</script>

{#if id && existing.isPending && !loaded}
	<p class="m-0 text-sm text-muted">Loading the appointment...</p>
{:else if id && existing.isError}
	<div role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
		<p class="m-0 text-sm font-medium text-ink">{appointmentProblemText(isApiError(existing.error) && !existing.error.isNetworkError ? existing.error.status : 0)}</p>
		<a href="/dashboard/appointments" class={BUTTON}>Back to appointments</a>
	</div>
{:else}
	<form data-appointment-form onsubmit={submit} novalidate class="flex flex-col gap-6">
		<div class="flex flex-col gap-6 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
			<label class="flex flex-col gap-2"><span class={LABEL}>Patient name *</span><input bind:value={form.patient} class={FIELD} />{#if errors.patient}<span role="alert" class="text-sm font-medium text-ink">{errors.patient}</span>{/if}</label>
			<label class="flex flex-col gap-2"><span class={LABEL}>Phone</span><input type="tel" bind:value={form.phone} placeholder="+880 1712-345678" class={FIELD} /></label>
			<label class="flex flex-col gap-2"><span class={LABEL}>Email</span><input type="email" bind:value={form.email} class={FIELD} />{#if errors.email}<span role="alert" class="text-sm font-medium text-ink">{errors.email}</span>{/if}</label>
			<label class="flex flex-col gap-2">
				<span class={LABEL}>Service *</span>
				<select bind:value={form.serviceId} class={FIELD}>
					<option value="">Choose a service</option>
					{#if loaded && !loaded.serviceId && loaded.serviceLabel}
						<option value={KEEP_SERVICE_ID}>{loaded.serviceLabel}</option>
					{:else if loaded && loaded.serviceId && !services.data?.items.some((item) => item.id === loaded?.serviceId)}
						<option value={loaded.serviceId}>{loaded.serviceLabel}</option>
					{/if}
					{#each services.data?.items ?? [] as item (item.id)}<option value={item.id}>{item.name.en || item.name.bn}</option>{/each}
				</select>
				{#if errors.service}<span role="alert" class="text-sm font-medium text-ink">{errors.service}</span>{/if}
			</label>
			<label class="flex flex-col gap-2"><span class={LABEL}>Date *</span><input type="date" bind:value={form.date} class={FIELD} />{#if errors.date}<span role="alert" class="text-sm font-medium text-ink">{errors.date}</span>{/if}</label>
			<label class="flex flex-col gap-2">
				<span class={LABEL}>Chamber *</span>
				<select bind:value={form.chamberId} class={FIELD}>
					<option value="">Choose a chamber or online</option>
					{#if loaded && loaded.chamberId && !chambers.data?.items.some((item) => item.id === loaded?.chamberId)}<option value={loaded.chamberId}>{loaded.chamberName?.en || loaded.chamberName?.bn}</option>{/if}
					{#each chambers.data?.items ?? [] as item (item.id)}<option value={item.id}>{item.name.en || item.name.bn}</option>{/each}
					<option value="online">Online video</option>
				</select>
				<p class="m-0 text-sm text-muted">Choose the chamber (or online) to give the patient a serial number. Every appointment is 10 minutes, one after the other, and a time can go to one patient only.</p>
				{#if errors.chamber}<span role="alert" class="text-sm font-medium text-ink">{errors.chamber}</span>{/if}
			</label>
			<label class="flex flex-col gap-2">
				<span class={LABEL}>Time *</span>
				<select bind:value={form.time} disabled={timeChoices.length === 0} class={FIELD}>
					<option value="">Choose a time</option>
					{#each timeChoices as choice (choice.time)}<option value={choice.time}>{choice.label}</option>{/each}
				</select>
				<p class="m-0 text-sm text-muted">{timeHint}</p>
				{#if errors.time}<span role="alert" class="text-sm font-medium text-ink">{errors.time}</span>{/if}
			</label>
			<label class="flex flex-col gap-2">
				<span class={LABEL}>Status *</span>
				<select bind:value={form.status} class={FIELD}>{#each STATUSES as option (option.value)}<option value={option.value}>{option.label}</option>{/each}</select>
			</label>
			<label class="flex flex-col gap-2"><span class={LABEL}>Notes</span><textarea bind:value={form.note} rows="3" class="{FIELD} resize-y"></textarea></label>
		</div>
		<div class="flex flex-wrap gap-3">
			<a href="/dashboard/appointments" class={BUTTON}>Cancel</a>
			<button type="submit" disabled={save.isPending} class={PRIMARY}>{save.isPending ? 'Saving...' : id ? 'Save' : 'Add appointment'}</button>
		</div>
	</form>
{/if}
