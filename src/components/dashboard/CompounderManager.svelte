<script lang="ts">
	import { COUNTRY_CODES, DEFAULT_COUNTRY_CODE } from '../../lib/auth-ui/phone';
	import { MODULE_LABELS } from '../../lib/staff/labels';
	import { PERMISSION_MODULES, accessibleModules, can, hasFullAccess, setModule, type ModuleId, type Permissions } from '../../lib/staff/permissions';
	import {
		addCompounder,
		setCompounderActive,
		setCompounderPermissions,
		updateCompounder,
		type Compounder,
		type CompounderErrors,
		type CompounderInput,
	} from '../../lib/staff/store';

	/** Compounders and what each may do. Saved on the server, so it decides what a compounder can open and change. */
	interface Props {
		/** The list the server has now. */
		initial: Compounder[];
		/** The hospitals (chambers) a compounder can be assigned to. */
		hospitals?: readonly { id: string; label: string }[];
	}

	let { initial, hospitals = [] }: Props = $props();
	const hospitalName = (id: string | undefined) => hospitals.find((hospital) => hospital.id === id)?.label;

	const FIELD =
		'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 aria-invalid:border-ink aria-invalid:ring-2 aria-invalid:ring-ink/20';
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-3.5 py-2 font-body text-sm font-medium text-brand transition hover:bg-mist/60';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature';
	const EMPTY_INPUT: CompounderInput = { name: '', countryCode: DEFAULT_COUNTRY_CODE, phone: '', email: '', chamberId: '' };
	const SAVED_NOTE_MS = 2500;

	let list = $state<Compounder[]>(initial);
	let saveFailed = $state(false);
	let editing = $state<{ id: string | null; input: CompounderInput } | null>(null);
	let errors = $state<CompounderErrors>({});
	let openId = $state<string | null>(null);
	let savedNote = $state(false);
	let noteTimer: ReturnType<typeof setTimeout> | undefined;

	const opened = $derived(list.find((item) => item.id === openId));
	/** The ticks of the open person that are not saved yet. Nothing changes for the compounder until Save. */
	let draft = $state<Permissions | null>(null);
	const shown = $derived(draft ?? opened?.permissions ?? {});

	async function persist(next: Compounder[]): Promise<boolean> {
		try {
			const response = await fetch('/api/admin/compounders', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'dashboard' },
				body: JSON.stringify({ compounders: next }),
			});
			return response.ok;
		} catch {
			return false;
		}
	}

	async function commit(next: Compounder[]) {
		const before = list;
		list = next;
		saveFailed = false;
		if (!(await persist(next))) {
			list = before;
			saveFailed = true;
			return;
		}
		savedNote = true;
		clearTimeout(noteTimer);
		noteTimer = setTimeout(() => (savedNote = false), SAVED_NOTE_MS);
	}

	function startAdd() {
		editing = { id: null, input: { ...EMPTY_INPUT } };
		errors = {};
	}

	function startEdit(item: Compounder) {
		const country = COUNTRY_CODES.find((code) => item.phone.startsWith(code.dial));
		const dial = country?.dial ?? DEFAULT_COUNTRY_CODE;
		editing = { id: item.id, input: { name: item.name, countryCode: dial, phone: item.phone.slice(dial.length), email: item.email, chamberId: item.chamberId ?? '' } };
		errors = {};
	}

	function save(event: SubmitEvent) {
		event.preventDefault();
		if (!editing) return;
		const result = editing.id ? updateCompounder(list, editing.id, editing.input) : addCompounder(list, editing.input, Date.now());
		if (!result.ok) {
			errors = result.errors;
			return;
		}
		commit(result.list);
		if (!editing.id) {
			openId = result.value.id;
			draft = null;
		}
		editing = null;
		errors = {};
	}

	const accessCount = (item: Compounder) => accessibleModules(item.permissions).length;

	function toggleModule(module: ModuleId, on: boolean) {
		draft = setModule(shown, module, on);
		savedNote = false;
	}

	async function savePermissions(item: Compounder) {
		if (!draft) return;
		const next = draft;
		await commit(setCompounderPermissions(list, item.id, next));
		const count = accessibleModules(next).length;
		const detail = saveFailed
			? 'Nothing was changed. Check your connection and try again.'
			: `${item.name} can now use ${count} of ${PERMISSION_MODULES.length} areas.`;
		window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message: saveFailed ? 'Permissions not saved' : 'Permissions saved', kind: saveFailed ? 'error' : 'success', detail } }));
		if (!saveFailed) draft = null;
	}

	function openProfile(item: Compounder) {
		openId = openId === item.id ? null : item.id;
		draft = null;
		savedNote = false;
	}
</script>

<div class="flex min-w-0 flex-col gap-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<p class="m-0 max-w-2xl font-body text-sm text-muted">
			Add your assistants and choose what each one can see and do. Every area is open from the start, except Finance, Messages and Clinic Settings, which stay closed until you tick them. Only you add compounders and give permissions.
		</p>
		<button type="button" data-compounder-add onclick={startAdd} class={PRIMARY}>Add compounder</button>
	</div>

	{#if editing}
		<form data-compounder-form onsubmit={save} novalidate class="flex flex-col gap-4 rounded-2xl border border-card-border/40 bg-mist-light/30 p-5">
			<h2 class="m-0 font-display text-lg font-semibold text-ink">{editing.id ? 'Edit compounder' : 'New compounder'}</h2>
			<div class="grid gap-4 md:grid-cols-2">
				<label class="flex flex-col gap-1.5">
					<span class="font-body text-sm font-medium text-ink">Name</span>
					<input name="name" bind:value={editing.input.name} autocomplete="off" aria-invalid={errors.name ? 'true' : undefined} class={FIELD} />
					{#if errors.name}<span data-compounder-error="name" role="alert" class="text-sm font-medium text-ink">{errors.name}</span>{/if}
				</label>
				<label class="flex flex-col gap-1.5">
					<span class="font-body text-sm font-medium text-ink">Email (optional)</span>
					<input name="email" type="email" bind:value={editing.input.email} autocomplete="off" aria-invalid={errors.email ? 'true' : undefined} class={FIELD} />
					{#if errors.email}<span data-compounder-error="email" role="alert" class="text-sm font-medium text-ink">{errors.email}</span>{/if}
				</label>
				<div class="flex flex-col gap-1.5 md:col-span-2">
					<span class="font-body text-sm font-medium text-ink">Phone number</span>
					<div class="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-2">
						<select name="countryCode" aria-label="Country code" bind:value={editing.input.countryCode} class={FIELD}>
							{#each COUNTRY_CODES as country (country.iso)}
								<option value={country.dial}>{country.iso} {country.dial}</option>
							{/each}
						</select>
						<input name="phone" type="tel" inputmode="tel" bind:value={editing.input.phone} autocomplete="off" aria-label="Phone number" aria-invalid={errors.phone ? 'true' : undefined} class={FIELD} />
					</div>
					{#if errors.phone}<span data-compounder-error="phone" role="alert" class="text-sm font-medium text-ink">{errors.phone}</span>{/if}
				</div>
				<label class="flex flex-col gap-1.5 md:col-span-2">
					<span class="font-body text-sm font-medium text-ink">Chamber</span>
					<select name="chamberId" data-compounder-hospital bind:value={editing.input.chamberId} class={FIELD}>
						<option value="">No chamber yet</option>
						{#each hospitals as hospital (hospital.id)}
							<option value={hospital.id}>{hospital.label}</option>
						{/each}
					</select>
					<span class="font-body text-xs text-muted">The chamber (hospital) this compounder records patient payments for. They can record collections for it only, and its hospital charge is taken off automatically.</span>
				</label>
			</div>
			<div class="flex flex-wrap gap-2">
				<button type="submit" data-compounder-save class={PRIMARY}>{editing.id ? 'Save changes' : 'Add compounder'}</button>
				<button type="button" onclick={() => (editing = null)} class={BUTTON}>Cancel</button>
			</div>
		</form>
	{/if}

	<ul class="m-0 grid list-none gap-3 p-0" aria-label="Compounders">
		{#each list as item (item.id)}
			<li data-compounder-row data-id={item.id} class="grid min-w-0 gap-3 rounded-2xl border border-card-border/40 bg-mist-light/30 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
				<div class="flex min-w-0 flex-col gap-1">
					<div class="flex flex-wrap items-center gap-2">
						<span class="wrap-break-word font-display text-lg font-semibold text-ink">{item.name}</span>
						<span
							data-compounder-status
							data-active={item.active}
							class={['rounded-full px-2.5 py-0.5 font-body text-xs font-medium', item.active ? 'bg-brand text-surface' : 'bg-mist text-muted']}
						>
							{item.active ? 'Active' : 'Inactive'}
						</span>
					</div>
					<span data-compounder-phone class="font-body text-sm text-ink">{item.phone}</span>
					<span class="font-body text-sm text-muted">{item.email || 'No email'} &middot; Access to <span data-compounder-access-count>{accessCount(item)}</span> of {PERMISSION_MODULES.length} areas</span>
					<span data-compounder-hospital-name class="font-body text-sm text-muted">Chamber: {hospitalName(item.chamberId) ?? 'none yet (cannot record collections)'}</span>
				</div>
				<div class="flex flex-wrap gap-2">
					<button type="button" data-compounder-open onclick={() => openProfile(item)} aria-expanded={openId === item.id} class={BUTTON}>Permissions</button>
					<button type="button" data-compounder-edit onclick={() => startEdit(item)} class={BUTTON}>Edit</button>
				</div>
			</li>
		{:else}
			<li class="rounded-2xl border border-card-border/40 p-6 text-center font-body text-sm text-muted">No compounders yet. Add the first one.</li>
		{/each}
	</ul>

	{#if opened}
		<section data-compounder-profile aria-label={`Profile of ${opened.name}`} class="flex min-w-0 flex-col gap-5 rounded-2xl border border-card-border/40 bg-mist-light/30 p-4 xs:p-6">
			<div class="flex flex-wrap items-start justify-between gap-4">
				<div class="flex min-w-0 flex-col gap-1">
					<h2 class="m-0 wrap-break-word font-display text-xl font-semibold text-ink">{opened.name}</h2>
					<p class="m-0 font-body text-sm text-muted">{opened.phone}{opened.email ? ` · ${opened.email}` : ''}</p>
				</div>
				<label class="flex cursor-pointer items-center gap-3 font-body text-sm font-medium text-ink">
					<input type="checkbox" role="switch" data-compounder-active checked={opened.active} onchange={(event) => commit(setCompounderActive(list, opened.id, event.currentTarget.checked))} class="size-5 accent-brand" />
					{opened.active ? 'Active' : 'Inactive'}
				</label>
			</div>

			<div class="flex flex-col gap-1">
				<h3 class="m-0 font-display text-base font-semibold text-ink">What this person can do</h3>
				<p class="m-0 font-body text-sm text-muted">Tick an area to give full access to it: seeing, adding, changing, deleting and publishing. Then press Save.</p>
			</div>

			<div class="grid gap-3 min-[1200px]:grid-cols-2">
				{#each PERMISSION_MODULES as module (module.id)}
					<label class="flex min-w-0 cursor-pointer items-center gap-3 rounded-xl border border-card-border/40 bg-surface/60 p-3.5 font-body text-sm font-medium text-ink transition hover:bg-surface">
						<input type="checkbox" data-permission-module={module.id} checked={can(shown, module.id, 'view')} onchange={(event) => toggleModule(module.id, event.currentTarget.checked)} class="size-4 shrink-0 accent-brand" />
						<span class="min-w-0 flex-1">{MODULE_LABELS[module.id]}</span>
						{#if can(shown, module.id, 'view') && !hasFullAccess(shown, module.id)}
							<span data-permission-limited={module.id} class="shrink-0 rounded-full bg-mist px-2 py-0.5 text-xs font-normal text-muted">Some actions only</span>
						{/if}
					</label>
				{/each}
			</div>

			<div class="flex flex-wrap items-center gap-3">
				<button type="button" data-permissions-save disabled={!draft} onclick={() => savePermissions(opened)} class="{PRIMARY} disabled:cursor-not-allowed disabled:opacity-50">Save</button>
				<button type="button" data-permissions-undo disabled={!draft} onclick={() => (draft = null)} class="{BUTTON} disabled:cursor-not-allowed disabled:opacity-50">Undo changes</button>
				{#if draft}<span data-permissions-unsaved class="font-body text-sm text-muted">You have changes that are not saved yet.</span>{/if}
				<span data-compounder-saved role="status" class="font-body text-sm text-brand">{savedNote ? 'Saved' : ''}</span>
				{#if saveFailed}<span data-compounder-save-failed role="alert" class="font-body text-sm font-medium text-ink">Could not save. Please try again.</span>{/if}
			</div>
		</section>
	{/if}
</div>
