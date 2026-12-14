<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { COUNTRY_CODES, DEFAULT_COUNTRY_CODE, limitPhoneInput } from '../../lib/auth-ui/phone';
	import { fade, fly } from 'svelte/transition';
	import { createMutation } from '@tanstack/svelte-query';
	import { createCompounder, getCompounder, listCompounders, saveCompounders, updateCompounderInfo, updateCompounderPermissions, updateCompounderStatus } from '../../lib/api/api';
	import { setBackendUrl } from '../../lib/api/backend';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { attachApiIds, isActiveStatus, permissionPayload, permissionsFromApi } from '../../lib/staff/api-map';
	import { compounderApiErrors, compounderCreateBody } from '../../lib/staff/create-body';
	import { MODULE_GROUPS, MODULE_HINTS, MODULE_LABELS } from '../../lib/staff/labels';
	import { PERMISSION_MODULES, accessibleModules, can, hasFullAccess, setModule, type ModuleId, type Permissions } from '../../lib/staff/permissions';
	import {
		addCompounder,
		setCompounderActive,
		setCompounderPermissions,
		FULL_ACCESS_PERMISSIONS,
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
		/** The backend address. A new compounder is posted there. */
		backendUrl: string;
	}

	let { initial, hospitals = [], backendUrl }: Props = $props();
	setBackendUrl(untrack(() => backendUrl));
	const hospitalName = (id: string | undefined) => hospitals.find((hospital) => hospital.id === id)?.label;

	const FIELD =
		'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 aria-invalid:border-ink aria-invalid:ring-2 aria-invalid:ring-ink/20';
	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-3.5 py-2 font-body text-sm font-medium text-brand transition hover:bg-mist/60';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-5 py-2.5 font-body text-sm font-medium text-surface transition hover:bg-feature';
	const EMPTY_INPUT: CompounderInput = { name: '', countryCode: DEFAULT_COUNTRY_CODE, phone: '', email: '', chamberId: '' };
	const SAVED_NOTE_MS = 2500;
	/** A switch drawn on the checkbox itself, so the label, the keyboard and the tests all use the real input. */
	const SWITCH =
		'relative h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-card-border transition-colors before:absolute before:left-0.5 before:top-0.5 before:size-5 before:rounded-full before:bg-surface before:shadow before:transition-transform before:content-[\'\'] checked:bg-brand checked:before:translate-x-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

	let list = $state<Compounder[]>(initial);
	let saveFailed = $state(false);
	let problem = $state('');
	let creating = $state(false);
	const serverId = (item: Compounder) => item.apiId || item.id;
	const refused = (error: unknown) => (isApiError(error) && error.status === 404 ? 'This compounder is not on the server.' : isApiError(error) && error.message ? error.message : 'Could not save. Please try again.');

	onMount(() => {
		if (!backendUrl) return;
		void listCompounders()
			.then((records) => {
				list = attachApiIds(list, records);
			})
			.catch(() => {
				/* The page already has its list. */
			});
	});
	let editing = $state<{ id: string | null; input: CompounderInput } | null>(null);
	let errors = $state<CompounderErrors>({});
	let openId = $state<string | null>(null);
	let savedNote = $state(false);
	let noteTimer: ReturnType<typeof setTimeout> | undefined;

	const opened = $derived(list.find((item) => item.id === openId));
	/** The ticks of the open person that are not saved yet. Nothing changes for the compounder until Save. */
	let draft = $state<Permissions | null>(null);
	const shown = $derived(draft ?? opened?.permissions ?? {});

	/** The same ticks, whatever the order. Ticking everything and clearing it again leaves nothing to save. */
	const asText = (permissions: Permissions) =>
		JSON.stringify(
			Object.entries(permissions)
				.filter(([, actions]) => actions && actions.length > 0)
				.map(([id, actions]) => [id, [...(actions ?? [])].sort()])
				.sort(([a], [b]) => String(a).localeCompare(String(b))),
		);
	/** Whether the ticks differ from what is saved: only then is there something to save or lose. */
	const dirty = $derived(draft !== null && opened !== undefined && asText(draft) !== asText(opened.permissions));
	/** Asked when the window is closed with ticks that are not saved. */
	let leaving = $state(false);

	const saveList = createMutation(() => ({ mutationFn: saveCompounders }), () => getQueryClient());

	async function persist(next: Compounder[]): Promise<boolean> {
		try {
			await saveList.mutateAsync(next);
			return true;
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

	// The number box takes only the digits the chosen country's numbers have.
	$effect(() => {
		if (!editing) return;
		const limited = limitPhoneInput(editing.input.countryCode, editing.input.phone);
		if (limited !== editing.input.phone) editing.input.phone = limited;
	});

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

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (!editing || creating) return;
		const current = editing;
		const result = current.id ? updateCompounder(list, current.id, current.input) : addCompounder(list, current.input, Date.now());
		if (!result.ok) {
			errors = result.errors;
			return;
		}
		if (current.id) {
			creating = true;
			saveFailed = false;
			problem = '';
			try {
				const existing = list.find((item) => item.id === current.id);
				await updateCompounderInfo(
					existing?.apiId || current.id,
					compounderCreateBody({
						name: result.value.name,
						phone: result.value.phone,
						email: result.value.email,
						countryCode: current.input.countryCode,
					}),
				);
				const person: Compounder = { ...result.value, apiId: existing?.apiId, chamberId: existing?.chamberId };
				if (!person.chamberId) delete person.chamberId;
				await commit(result.list.map((item) => (item.id === result.value.id ? person : item)));
				editing = null;
				errors = {};
			} catch (error) {
				const found = isApiError(error) ? compounderApiErrors(error.data, error.message) : {};
				if (found.name || found.phone || found.email) errors = found;
				else {
					saveFailed = true;
					problem = refused(error);
				}
			} finally {
				creating = false;
			}
			return;
		}
		creating = true;
		saveFailed = false;
		try {
			const created = await createCompounder(
				compounderCreateBody({
					name: result.value.name,
					phone: result.value.phone,
					email: result.value.email,
					countryCode: current.input.countryCode,
				}),
			);
			const person: Compounder = { ...result.value, id: created.id };
			delete person.chamberId;
			const next = result.list.map((item) => (item.id === result.value.id ? person : item));
			list = next;
			openId = person.id;
			draft = null;
			editing = null;
			errors = {};
			savedNote = true;
			clearTimeout(noteTimer);
			noteTimer = setTimeout(() => (savedNote = false), SAVED_NOTE_MS);
			await persist(next);
		} catch (error) {
			const found = isApiError(error) ? compounderApiErrors(error.data, error.message) : {};
			if (found.name || found.phone || found.email) errors = found;
			else saveFailed = true;
		} finally {
			creating = false;
		}
	}

	const accessCount = (item: Compounder) => accessibleModules(item.permissions).length;

	function toggleModule(module: ModuleId, on: boolean) {
		draft = setModule(shown, module, on);
		savedNote = false;
	}

	async function changeActive(item: Compounder, on: boolean) {
		if (creating) return;
		const before = list;
		list = setCompounderActive(list, item.id, on);
		saveFailed = false;
		problem = '';
		creating = true;
		try {
			await updateCompounderStatus(serverId(item), on ? 'active' : 'inactive');
			savedNote = true;
			clearTimeout(noteTimer);
			noteTimer = setTimeout(() => (savedNote = false), SAVED_NOTE_MS);
			await persist(list);
		} catch (error) {
			list = before;
			saveFailed = true;
			problem = refused(error);
		} finally {
			creating = false;
		}
	}

	async function savePermissions(item: Compounder) {
		if (!draft || creating) return;
		const next = draft;
		creating = true;
		saveFailed = false;
		problem = '';
		try {
			await updateCompounderPermissions(serverId(item), permissionPayload(next));
		} catch (error) {
			saveFailed = true;
			problem = refused(error);
			creating = false;
			window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message: 'Permissions not saved', kind: 'error', detail: problem } }));
			return;
		}
		creating = false;
		await commit(setCompounderPermissions(list, item.id, next));
		const count = accessibleModules(next).length;
		const detail = saveFailed ? 'Nothing was changed. Check your connection and try again.' : `${item.name} can now use ${count} of ${PERMISSION_MODULES.length} areas.`;
		window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message: saveFailed ? 'Permissions not saved' : 'Permissions saved', kind: saveFailed ? 'error' : 'success', detail } }));
		if (!saveFailed) draft = null;
	}

	/** Every area at once, or none: the buttons at the top of the permissions window. */
	function selectAll() {
		draft = { ...FULL_ACCESS_PERMISSIONS };
		savedNote = false;
	}
	function clearAll() {
		draft = {};
		savedNote = false;
	}

	const initialsOf = (name: string) =>
		name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((word) => word[0]!.toUpperCase())
			.join('');

	let closeButton: HTMLButtonElement | undefined = $state();

	function closeNow() {
		openId = null;
		draft = null;
		leaving = false;
		savedNote = false;
	}

	/** Closing with ticks not saved asks first, inside the window: save, drop them, or keep editing. */
	function closeProfile() {
		if (dirty) leaving = true;
		else closeNow();
	}

	async function saveAndClose() {
		if (!opened) return;
		await savePermissions(opened);
		if (!saveFailed) closeNow();
		else leaving = false;
	}

	// While the window is open the page behind it does not scroll, and the close button has the focus.
	$effect(() => {
		if (!opened) return;
		const before = document.documentElement.style.overflow;
		document.documentElement.style.overflow = 'hidden';
		closeButton?.focus();
		return () => {
			document.documentElement.style.overflow = before;
		};
	});

	function onKeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !opened) return;
		if (leaving) leaving = false;
		else closeProfile();
	}

	async function openProfile(item: Compounder) {
		const next = openId === item.id ? null : item.id;
		openId = next;
		leaving = false;
		draft = null;
		savedNote = false;
		saveFailed = false;
		problem = '';
		if (!next) return;
		try {
			const record = await getCompounder(serverId(item));
			const permissions = permissionsFromApi(record);
			list = list.map((person) =>
				person.id === item.id
					? {
							...person,
							apiId: record.id || person.apiId,
							active: record.status ? isActiveStatus(record.status) : person.active,
							...(permissions ? { permissions } : {}),
						}
					: person,
			);
		} catch {
			/* The switches already on the page stay. */
		}
	}
</script>

<svelte:window onkeydown={onKeydown} />

<div class="flex min-w-0 flex-col gap-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<p class="m-0 max-w-2xl font-body text-sm text-muted">
			Add your assistants and choose what each one can see and do. A new compounder starts with every area closed. Press Permissions to switch on what they may use, one area at a time or all at once. Only you add compounders and give permissions.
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
						<input name="phone" type="tel" inputmode="numeric" bind:value={editing.input.phone} autocomplete="off" aria-label="Phone number" aria-invalid={errors.phone ? 'true' : undefined} class={FIELD} />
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
					<span class="font-body text-xs text-muted">Chamber is not saved. The server does not take a chamber.</span>
				</label>
			</div>
			<div class="flex flex-wrap gap-2">
				<button type="submit" data-compounder-save class={PRIMARY} disabled={creating}>{editing.id ? 'Save changes' : 'Add compounder'}</button>
				<button type="button" onclick={() => (editing = null)} class={BUTTON}>Cancel</button>
				{#if saveFailed}<span data-compounder-save-failed role="alert" class="font-body text-sm font-medium text-ink">{problem || 'Could not save. Please try again.'}</span>{/if}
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
		{@const total = PERMISSION_MODULES.length}
		{@const count = accessibleModules(shown).length}
		<div class="fixed inset-0 z-55">
			<button type="button" data-permissions-backdrop tabindex="-1" aria-label="Close" onclick={closeProfile} transition:fade={{ duration: 150 }} class="absolute inset-0 m-0 cursor-default border-0 bg-ink/45 p-0 backdrop-blur-[2px]"></button>
			<section
				data-compounder-profile
				role="dialog"
				aria-modal="true"
				aria-label={`Permissions of ${opened.name}`}
				transition:fly={{ x: 48, duration: 200 }}
				class="absolute inset-y-0 right-0 flex w-full min-w-0 flex-col bg-surface shadow-2xl sm:max-w-xl sm:rounded-l-3xl"
			>
				<header class="flex items-start gap-4 border-b border-card-border/40 px-5 py-5 xs:px-7">
					<span aria-hidden="true" class="grid size-12 shrink-0 place-items-center rounded-full bg-brand font-display text-base font-semibold text-surface">{initialsOf(opened.name)}</span>
					<div class="flex min-w-0 flex-1 flex-col gap-0.5">
						<h2 class="m-0 wrap-break-word font-display text-xl font-semibold leading-tight text-ink">{opened.name}</h2>
						<p class="m-0 wrap-break-word font-body text-sm text-muted">{opened.phone}{opened.email ? ` · ${opened.email}` : ''}</p>
						<label class="mt-2 inline-flex w-fit cursor-pointer items-center gap-2.5 font-body text-sm font-medium text-ink">
							<input type="checkbox" role="switch" data-compounder-active checked={opened.active} disabled={creating} onchange={(event) => changeActive(opened, event.currentTarget.checked)} class={SWITCH} />
							{opened.active ? 'Active' : 'Inactive'}
						</label>
					</div>
					<button type="button" bind:this={closeButton} data-permissions-close aria-label="Close" onclick={closeProfile} class="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-card-border/60 bg-transparent text-ink transition hover:bg-mist/60">
						<svg viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"></path></svg>
					</button>
				</header>

				<div class="flex flex-col gap-3 border-b border-card-border/40 bg-mist-light/40 px-5 py-4 xs:px-7">
					<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
						<p class="m-0 font-body text-sm text-muted"><strong data-permissions-count class="font-display text-lg font-semibold text-ink">{count}</strong> of {total} areas switched on</p>
						<div class="flex flex-wrap gap-2">
							<button type="button" data-permissions-all disabled={count === total} onclick={selectAll} class="{BUTTON} disabled:cursor-not-allowed disabled:opacity-40">Select all</button>
							<button type="button" data-permissions-none disabled={count === 0} onclick={clearAll} class="{BUTTON} disabled:cursor-not-allowed disabled:opacity-40">Clear all</button>
						</div>
					</div>
					<div class="h-1.5 w-full overflow-hidden rounded-full bg-card-border/40" aria-hidden="true">
						<div class="h-full rounded-full bg-brand transition-[width] duration-300" style={`width: ${(count / total) * 100}%`}></div>
					</div>
				</div>

				<div class="slim-scroll flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-5 py-5 xs:px-7">
					{#each MODULE_GROUPS as group (group.id)}
						<div data-permission-group={group.id} class="flex flex-col gap-2.5">
							<h3 class="m-0 font-body text-xs font-semibold uppercase tracking-wider text-muted">{group.label}</h3>
							{#each group.modules as id (id)}
								<label class={['flex min-w-0 cursor-pointer items-center gap-4 rounded-2xl border p-3.5 transition', can(shown, id, 'view') ? 'border-brand/50 bg-mist/60' : 'border-card-border/40 bg-surface hover:bg-mist-light/50']}>
									<span class="flex min-w-0 flex-1 flex-col gap-0.5">
										<span class="wrap-break-word font-body text-sm font-semibold text-ink">{MODULE_LABELS[id]}</span>
										<span class="font-body text-xs text-muted">{MODULE_HINTS[id]}</span>
										{#if id === 'settings'}<span class="font-body text-xs text-muted">Clinic Settings is not saved. The server does not take this area.</span>{/if}
										{#if can(shown, id, 'view') && !hasFullAccess(shown, id)}
											<span data-permission-limited={id} class="mt-1 w-fit rounded-full bg-mist px-2 py-0.5 text-xs font-normal text-muted">Some actions only</span>
										{/if}
									</span>
									<input type="checkbox" role="switch" data-permission-module={id} checked={can(shown, id, 'view')} onchange={(event) => toggleModule(id, event.currentTarget.checked)} class={SWITCH} />
								</label>
							{/each}
						</div>
					{/each}
				</div>

				<footer class="flex flex-wrap items-center gap-3 border-t border-card-border/40 bg-surface px-5 py-4 xs:px-7">
					<button type="button" data-permissions-save disabled={!dirty} onclick={() => savePermissions(opened)} class="{PRIMARY} disabled:cursor-not-allowed disabled:opacity-50">Save</button>
					<button type="button" data-permissions-undo disabled={!dirty} onclick={() => (draft = null)} class="{BUTTON} disabled:cursor-not-allowed disabled:opacity-50">Undo changes</button>
					{#if dirty}<span data-permissions-unsaved class="font-body text-sm text-muted">You have changes that are not saved yet.</span>{/if}
					<span data-compounder-saved role="status" class="font-body text-sm text-brand">{savedNote ? 'Saved' : ''}</span>
					{#if saveFailed}<span data-compounder-save-failed role="alert" class="font-body text-sm font-medium text-ink">{problem || 'Could not save. Please try again.'}</span>{/if}
				</footer>

				{#if leaving}
					<div data-permissions-confirm role="alertdialog" aria-modal="true" aria-labelledby="permissions-confirm-title" aria-describedby="permissions-confirm-text" transition:fade={{ duration: 120 }} class="absolute inset-0 z-10 grid place-items-center bg-ink/40 p-5 backdrop-blur-[1px] sm:rounded-l-3xl">
						<div in:fly={{ y: 12, duration: 160 }} class="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-surface p-6 shadow-2xl">
							<span aria-hidden="true" class="grid size-11 place-items-center rounded-full bg-mist text-brand">
								<svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"></path><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"></path></svg>
							</span>
							<div class="flex flex-col gap-1.5">
								<h3 id="permissions-confirm-title" class="m-0 font-display text-lg font-semibold text-ink">Save your changes?</h3>
								<p id="permissions-confirm-text" class="m-0 font-body text-sm text-muted">You changed what {opened.name} can use, and it is not saved yet. If you close now, the changes are lost.</p>
							</div>
							<div class="flex flex-col gap-2">
								<button type="button" data-confirm-save onclick={saveAndClose} class="{PRIMARY} w-full">Save and close</button>
								<button type="button" data-confirm-discard onclick={closeNow} class="{BUTTON} w-full">Discard changes</button>
								<button type="button" data-confirm-keep onclick={() => (leaving = false)} class="w-full cursor-pointer rounded-lg border-0 bg-transparent px-3.5 py-2 font-body text-sm font-medium text-muted transition hover:text-ink">Keep editing</button>
							</div>
						</div>
					</div>
				{/if}
			</section>
		</div>
	{/if}
</div>
