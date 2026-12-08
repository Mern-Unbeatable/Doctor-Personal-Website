<script lang="ts">
	import { inGroup, initialsOf, searchPatients, type CareFilter, type CarePatient } from '../../lib/dashboard/care';

	/**
	 * The patients on the Patient Care page, split into Offline (seen in a chamber) and Online (seen by video). The
	 * three cards on top are also the filter; the list under them can be searched and grows on request.
	 */
	interface Props {
		patients: readonly CarePatient[];
		/** Where one patient is opened. Left out, the name is not a link (the person may not change patients). */
		openHref?: (id: string) => string;
		/** The patient whose documents are shown, if one is chosen. */
		selectedId?: string | null;
		/** A click on a card chooses that patient; a click on the chosen one shows everyone again. */
		onSelect?: (id: string | null) => void;
		/** Set when the list was already limited by the API, so it is not filtered again. */
		filtered?: boolean;
		/** The three cards' numbers. All, Offline and Online, from the API totals. */
		counts?: { all: number; offline: number; online: number };
		onFilter?: (filter: CareFilter) => void;
		onSearch?: (query: string) => void;
	}

	let { patients, openHref, selectedId = null, onSelect, filtered = false, counts, onFilter, onSearch }: Props = $props();

	const toggle = (id: string) => onSelect?.(selectedId === id ? null : id);
	function onCardKey(event: KeyboardEvent, id: string) {
		if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		toggle(id);
	}

	const PAGE_SIZE = 6;
	const FILTERS: readonly { id: CareFilter; label: string; hint: string }[] = [
		{ id: 'all', label: 'All patients', hint: 'Everyone' },
		{ id: 'offline', label: 'Offline', hint: 'Visit the chamber' },
		{ id: 'online', label: 'Online', hint: 'Video consultation' },
	];

	let filter = $state<CareFilter>('all');
	let query = $state('');
	let shown = $state(PAGE_SIZE);

	const count = (id: CareFilter) => (counts ? counts[id] : inGroup(patients, id).length);
	const matches = $derived(filtered ? [...patients] : searchPatients(inGroup(patients, filter), query));
	const visible = $derived(matches.slice(0, shown));

	const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
	const lastVisitText = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? dateFormat.format(new Date(`${iso}T00:00:00Z`)) : 'No visit yet');
	function choose(next: CareFilter) {
		filter = next;
		shown = PAGE_SIZE;
		onFilter?.(next);
	}
</script>

<section data-care-patients aria-label="Patients" class="flex min-w-0 flex-col gap-4 rounded-3xl bg-surface p-4 xs:p-5 lg:p-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h2 class="m-0 font-display text-lg font-semibold text-ink">Patients</h2>
		<input
			type="search"
			data-care-search
			bind:value={query}
			oninput={(event) => {
				shown = PAGE_SIZE;
				onSearch?.(event.currentTarget.value);
			}}
			placeholder="Search by name, phone or condition"
			aria-label="Search patients"
			class="w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2 font-body text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 sm:w-72"
		/>
	</div>

	<div role="group" aria-label="Show patients" class="grid grid-cols-3 gap-2 sm:gap-3">
		{#each FILTERS as item (item.id)}
			<button
				type="button"
				data-care-filter={item.id}
				aria-pressed={filter === item.id}
				onclick={() => choose(item.id)}
				class="group flex min-w-0 cursor-pointer flex-col items-start gap-1 rounded-2xl border border-card-border/50 bg-transparent p-3 text-left font-body sm:flex-row sm:items-center sm:gap-3 sm:p-3.5 transition hover:bg-mist/50 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-surface"
			>
				<span class="hidden size-11 shrink-0 place-items-center rounded-xl bg-mist text-brand group-aria-pressed:bg-surface/15 group-aria-pressed:text-surface sm:grid" aria-hidden="true">
					{#if item.id === 'online'}
						<svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" /></svg>
					{:else if item.id === 'offline'}
						<svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M12 8v3M10.5 9.5h3" /></svg>
					{:else}
						<svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8" /></svg>
					{/if}
				</span>
				<span class="flex min-w-0 flex-col leading-tight">
					<span data-care-count class="font-display text-2xl font-semibold">{count(item.id)}</span>
					<span class="truncate text-sm font-medium">{item.label}</span>
					<span class="hidden truncate text-xs opacity-75 sm:block">{item.hint}</span>
				</span>
			</button>
		{/each}
	</div>

	<ul data-care-list class="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
		{#each visible as patient (patient.id)}
			<li
				data-care-patient
				data-patient-id={patient.id}
				data-visit-type={patient.visitType}
				role={onSelect ? 'button' : undefined}
				tabindex={onSelect ? 0 : undefined}
				aria-pressed={onSelect ? selectedId === patient.id : undefined}
				title={onSelect ? (selectedId === patient.id ? "Show everyone's documents" : `Show ${patient.name}'s documents`) : undefined}
				onclick={onSelect ? () => toggle(patient.id) : undefined}
				onkeydown={onSelect ? (event) => onCardKey(event, patient.id) : undefined}
				class={[
					'flex min-w-0 items-center gap-3 rounded-2xl border p-3.5 transition',
					onSelect && 'cursor-pointer outline-none hover:border-brand/50 hover:bg-mist/50 focus-visible:ring-2 focus-visible:ring-brand/40',
					selectedId === patient.id ? 'border-brand bg-mist/60 ring-1 ring-brand' : 'border-card-border/40 bg-mist-light/30',
				]}
			>
				<span class="grid size-11 shrink-0 place-items-center rounded-full bg-mist font-display text-sm font-semibold text-brand" aria-hidden="true">{initialsOf(patient.name)}</span>
				<div class="flex min-w-0 flex-1 flex-col gap-0.5">
					{#if openHref}
						<a href={openHref(patient.id)} onclick={(event) => event.stopPropagation()} class="w-fit wrap-break-word font-display text-base font-semibold text-ink no-underline hover:text-brand">{patient.name}</a>
					{:else}
						<span class="wrap-break-word font-display text-base font-semibold text-ink">{patient.name}</span>
					{/if}
					<span class="wrap-break-word font-body text-sm text-muted">{typeof patient.age === 'number' ? `${patient.age} / ` : ''}{patient.gender}{patient.condition ? ` · ${patient.condition}` : ''}</span>
					<span class="wrap-break-word font-body text-xs text-muted">{patient.phone || 'No phone'} · Last visit {lastVisitText(patient.lastVisit)}</span>
				</div>
				<span
					data-care-badge={patient.visitType}
					class={[
						'shrink-0 rounded-full px-2.5 py-1 font-body text-xs font-medium',
						patient.visitType === 'online' ? 'bg-feature text-surface' : 'bg-brand-soft/30 text-brand',
					]}>{patient.visitType === 'online' ? 'Online' : 'Offline'}</span
				>
			</li>
		{:else}
			<li data-care-empty class="rounded-2xl border border-card-border/40 p-6 text-center font-body text-sm text-muted md:col-span-2">
				{(counts ? counts.all === 0 : patients.length === 0) ? 'No patients yet. Add one on the Patients page.' : 'No patient matches. Try another word or another group.'}
			</li>
		{/each}
	</ul>

	{#if matches.length > shown}
		<div class="flex flex-wrap items-center justify-between gap-3">
			<p data-care-showing class="m-0 font-body text-sm text-muted">Showing {visible.length} of {matches.length}</p>
			<button type="button" data-care-more onclick={() => (shown += PAGE_SIZE)} class="cursor-pointer rounded-lg border border-card-border bg-transparent px-4 py-2 font-body text-sm font-medium text-brand transition hover:bg-mist/60">Show more</button>
		</div>
	{/if}
</section>
