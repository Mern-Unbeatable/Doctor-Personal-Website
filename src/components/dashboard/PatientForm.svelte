<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { PATIENT_KEY, createPatient, deletePatient, getPatient, queryKeys, updatePatient } from '../../lib/api/api';
	import { setBackendUrl, type PatientRecord } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { bodyFromForm, changesFromForm, emptyPatientForm, formFromPatient, patientProblemText, validatePatientForm, type PatientForm, type PatientFormErrors } from '../../lib/patients/form';

	/** Add or change a patient, using the fields the dashboard already shows. */
	interface Props {
		backendUrl: string;
		id: string | null;
		canDelete?: boolean;
	}

	let { backendUrl, id, canDelete = false }: Props = $props();
	setBackendUrl(untrack(() => backendUrl));

	const client = () => getQueryClient();
	const FLASH_KEY = 'dr-flash';
	const FIELD = 'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-3 font-body text-[0.95rem] text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20';
	const LABEL = 'font-body text-sm font-medium text-ink';
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-5 py-2.5 font-body text-sm font-medium text-ink no-underline transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-50';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';
	const GENDERS = [
		{ value: 'Female', label: 'Female' },
		{ value: 'Male', label: 'Male' },
		{ value: 'Other', label: 'Other' },
	] as const;
	const VISITS = [
		{ value: 'offline', label: 'Offline (visits the chamber)' },
		{ value: 'online', label: 'Online (video consultation)' },
	] as const;

	let form = $state<PatientForm>(emptyPatientForm());
	let errors = $state<PatientFormErrors>({});
	let loaded = $state<PatientRecord | null>(null);

	const existing = createQuery(() => ({ queryKey: queryKeys.patient(id ?? 'new'), queryFn: () => getPatient(id!), enabled: id !== null, staleTime: 0 }), client);

	$effect(() => {
		const record = existing.data;
		if (!record || loaded) return;
		untrack(() => {
			loaded = record;
			form = formFromPatient(record);
		});
	});

	const save = createMutation(
		() => ({
			mutationFn: async () => {
				if (id && loaded) return updatePatient(id, changesFromForm(loaded, form));
				return createPatient(bodyFromForm(form));
			},
		}),
		client,
	);
	const remove = createMutation(() => ({ mutationFn: () => deletePatient(id!) }), client);

	const toast = (message: string, kind: 'success' | 'error', detail?: string) => window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind, detail } }));

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (save.isPending || (id && !loaded)) return;
		errors = validatePatientForm(form);
		if (Object.keys(errors).length > 0) return;
		try {
			const unchanged = id && loaded && Object.keys(changesFromForm(loaded, form)).length === 0;
			if (!unchanged) await save.mutateAsync();
			await client().invalidateQueries({ queryKey: PATIENT_KEY });
			sessionStorage.setItem(FLASH_KEY, id ? 'Patient saved.' : 'Patient added.');
			window.location.assign('/dashboard/patients');
		} catch (error) {
			const status = isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0;
			toast(id ? 'Patient not saved' : 'Patient not added', 'error', patientProblemText(status));
		}
	}

	async function removePatient() {
		if (!id || remove.isPending) return;
		try {
			await remove.mutateAsync();
			await client().invalidateQueries({ queryKey: PATIENT_KEY });
			sessionStorage.setItem(FLASH_KEY, 'Patient deleted.');
			window.location.assign('/dashboard/patients');
		} catch (error) {
			const status = isApiError(error) ? (error.isNetworkError ? 0 : error.status) : 0;
			toast('Patient not deleted', 'error', patientProblemText(status));
		}
	}
</script>

{#if id && existing.isPending && !loaded}
	<p class="m-0 text-sm text-muted">Loading the patient...</p>
{:else if id && existing.isError}
	<div role="alert" class="flex flex-col items-start gap-3 rounded-2xl border border-card-border/40 p-6">
		<p class="m-0 text-sm font-medium text-ink">{patientProblemText(isApiError(existing.error) && !existing.error.isNetworkError ? existing.error.status : 0)}</p>
		<a href="/dashboard/patients" class={BUTTON}>Back to patients</a>
	</div>
{:else}
	<form data-patient-form onsubmit={submit} novalidate class="flex flex-col gap-6">
		<div class="flex flex-col gap-6 rounded-3xl border border-card-border/40 bg-surface/80 p-6 xs:p-8">
			<label class="flex flex-col gap-2"><span class={LABEL}>Full name *</span><input bind:value={form.fullName} class={FIELD} />{#if errors.fullName}<span role="alert" class="text-sm font-medium text-ink">{errors.fullName}</span>{/if}</label>
			<label class="flex flex-col gap-2"><span class={LABEL}>Age *</span><input type="number" min="0" max="120" bind:value={form.age} class={FIELD} />{#if errors.age}<span role="alert" class="text-sm font-medium text-ink">{errors.age}</span>{/if}</label>
			<label class="flex flex-col gap-2">
				<span class={LABEL}>Gender</span>
				<select bind:value={form.gender} class={FIELD}>{#each GENDERS as option (option.value)}<option value={option.value}>{option.label}</option>{/each}</select>
			</label>
			<label class="flex flex-col gap-2"><span class={LABEL}>Phone</span><input bind:value={form.phone} class={FIELD} /></label>
			<label class="flex flex-col gap-2"><span class={LABEL}>Email</span><input type="email" bind:value={form.email} class={FIELD} />{#if errors.email}<span role="alert" class="text-sm font-medium text-ink">{errors.email}</span>{/if}</label>
			<label class="flex flex-col gap-2"><span class={LABEL}>Main condition</span><input bind:value={form.condition} class={FIELD} /></label>
			<label class="flex flex-col gap-2">
				<span class={LABEL}>Consultation type</span>
				<select bind:value={form.visitType} class={FIELD}>{#each VISITS as option (option.value)}<option value={option.value}>{option.label}</option>{/each}</select>
			</label>
			<label class="flex flex-col gap-2"><span class={LABEL}>Number of visits</span><input type="number" min="0" max="999" bind:value={form.visits} class={FIELD} />{#if errors.visits}<span role="alert" class="text-sm font-medium text-ink">{errors.visits}</span>{/if}</label>
			<label class="flex flex-col gap-2"><span class={LABEL}>Last visit</span><input type="date" bind:value={form.lastVisit} class={FIELD} />{#if errors.lastVisit}<span role="alert" class="text-sm font-medium text-ink">{errors.lastVisit}</span>{/if}</label>
			<label class="flex flex-col gap-2"><span class={LABEL}>Notes</span><textarea bind:value={form.notes} rows="4" class="{FIELD} resize-y"></textarea></label>
		</div>
		<div class="flex flex-wrap items-center gap-3">
			<a href="/dashboard/patients" class={BUTTON}>Cancel</a>
			<button type="submit" disabled={save.isPending} class={PRIMARY}>{save.isPending ? 'Saving...' : id ? 'Save' : 'Add patient'}</button>
			{#if id && canDelete}
				<button type="button" onclick={removePatient} disabled={remove.isPending} class="ml-auto cursor-pointer rounded-lg border border-red-200 bg-transparent px-5 py-2.5 font-body text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50">{remove.isPending ? 'Deleting...' : 'Delete'}</button>
			{/if}
		</div>
	</form>
{/if}
