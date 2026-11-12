<script lang="ts">
	import { PERMISSION_ACTIONS, can, type ActionId, type ModuleId, type Permissions } from '../../lib/staff/permissions';
	import { applyAction, availableActions, type WorkspaceItem } from '../../lib/staff/workspace';
	import type { PortalText } from '../../lib/portal/text';

	/**
	 * One area a compounder can open. It shows the items and only the buttons the doctor has switched on for this
	 * person. MOCK: changes stay on the screen (see lib/staff/workspace.ts).
	 */
	interface Props {
		module: ModuleId;
		permissions: Permissions;
		text: PortalText;
		items: readonly WorkspaceItem[];
		onItems: (next: WorkspaceItem[]) => void;
	}

	let { module, permissions, text, items, onItems }: Props = $props();

	const BUTTON = 'cursor-pointer rounded-lg border border-card-border bg-transparent px-3 py-1.5 font-body text-sm font-medium text-brand transition hover:bg-mist/60';
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-4 py-2 font-body text-sm font-medium text-surface transition hover:bg-feature';
	/** Actions that need a title typed in. */
	const WRITES: readonly ActionId[] = ['create', 'add', 'edit', 'update'];

	const granted = $derived(PERMISSION_ACTIONS.filter((action) => can(permissions, module, action)));
	const mine = $derived(availableActions(module).filter((action) => can(permissions, module, action)));
	const adder = $derived(mine.find((action) => action === 'create' || action === 'add'));
	const rowActions = $derived(mine.filter((action) => action !== 'create' && action !== 'add'));

	let editing = $state<{ action: ActionId; id?: string; title: string } | null>(null);

	function begin(action: ActionId, item?: WorkspaceItem) {
		editing = { action, id: item?.id, title: item && action !== 'create' && action !== 'add' ? item.title : '' };
	}

	function save(event: SubmitEvent) {
		event.preventDefault();
		if (!editing) return;
		onItems(applyAction(items, editing.action, editing.id, editing.title, Date.now()));
		editing = null;
	}

	function run(action: ActionId, item: WorkspaceItem) {
		if (WRITES.includes(action)) begin(action, item);
		else onItems(applyAction(items, action, item.id));
	}
</script>

<section data-staff-section={module} class="flex min-w-0 flex-col gap-4 rounded-2xl border border-card-border/40 bg-surface/70 p-4 xs:p-5" aria-label={text[`module.${module}`]}>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h2 class="m-0 font-display text-lg font-semibold text-ink">{text[`module.${module}`]}</h2>
		{#if adder}<button type="button" data-ws-action={adder} onclick={() => begin(adder)} class={PRIMARY}>{text['staff.ws.add']}</button>{/if}
	</div>

	{#if mine.length > 0}
		<p data-ws-can class="m-0 font-body text-sm text-muted">{text['staff.ws.can']} {granted.map((action) => text[`action.${action}`]).join(', ')}</p>
	{:else}
		<p data-ws-viewonly class="m-0 font-body text-sm text-muted">{text['staff.ws.viewOnly']}</p>
	{/if}

	{#if editing}
		<form onsubmit={save} class="flex flex-wrap items-end gap-3">
			<label class="flex min-w-48 flex-1 flex-col gap-1.5">
				<span class="font-body text-sm font-medium text-ink">{text['staff.ws.title']}</span>
				<input data-ws-input bind:value={editing.title} autocomplete="off" class="w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20" />
			</label>
			<button type="submit" data-ws-save class={PRIMARY}>{text['staff.ws.save']}</button>
			<button type="button" onclick={() => (editing = null)} class={BUTTON}>{text['staff.ws.cancel']}</button>
		</form>
	{/if}

	<ul class="m-0 grid list-none gap-3 p-0">
		{#each items as item (item.id)}
			<li data-ws-item class="grid min-w-0 gap-3 rounded-xl border border-card-border/40 bg-mist-light/30 p-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
				<div class="flex min-w-0 flex-wrap items-center gap-2">
					<span class="wrap-break-word font-body text-sm font-medium text-ink">{item.title}</span>
					<span class={['rounded-full px-2.5 py-0.5 font-body text-xs font-medium', item.status === 'published' ? 'bg-brand text-surface' : 'bg-mist text-muted']}>{item.status === 'published' ? text['staff.ws.published'] : text['staff.ws.draft']}</span>
				</div>
				{#if rowActions.length > 0}
					<div class="flex flex-wrap gap-2">
						{#each rowActions as action (action)}
							<button type="button" data-ws-item-action={action} onclick={() => run(action, item)} class={BUTTON}>{text[`action.${action}`]}</button>
						{/each}
					</div>
				{/if}
			</li>
		{:else}
			<li class="font-body text-sm text-muted">{text['staff.ws.empty']}</li>
		{/each}
	</ul>
	<p class="m-0 font-body text-xs text-muted">{text['staff.ws.demo']}</p>
</section>
