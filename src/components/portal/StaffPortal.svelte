<script lang="ts">
	import ModuleWorkspace from './ModuleWorkspace.svelte';
	import PortalFrame from './PortalFrame.svelte';
	import { fillTemplate, formatNumber } from '../../lib/auth-ui/format';
	import { clearMockSession, readMockSession } from '../../lib/auth-ui/session';
	import type { Locale } from '../../lib/i18n/locale';
	import { MODULE_ICONS, type NavItem } from '../../lib/portal/nav';
	import type { PortalText } from '../../lib/portal/text';
	import { resolveStaff } from '../../lib/staff/access';
	import { PERMISSION_ACTIONS, PERMISSION_MODULES, accessibleModules, can, type ModuleId } from '../../lib/staff/permissions';
	import { loadCompounders, registerDemoCompounder, saveCompounders, upgradeDemoCompounders } from '../../lib/staff/store';
	import { sampleItems, type WorkspaceItem } from '../../lib/staff/workspace';

	/**
	 * The compounder dashboard. Who the person is comes from the phone number they signed in with; what they can open
	 * comes from the permissions the doctor saved on the Compounders page (same browser, mock).
	 */
	interface Props {
		text: PortalText;
		locale: Locale;
		signInHref: string;
		homeHref: string;
		langLinks: { en: string; bn: string };
		/** True only on a local computer: shows the one-click "add this number" button. */
		demo?: boolean;
		/** What is on the real website now, per area. Areas without it show examples. */
		realItems?: Partial<Record<ModuleId, WorkspaceItem[]>>;
	}

	let { text, locale, signInHref, homeHref, langLinks, demo = false, realItems = {} }: Props = $props();

	const OVERVIEW = 'overview';
	/** The areas under the Clinic heading; the others are under Website, as in the doctor dashboard. */
	const CLINIC_MODULES: readonly string[] = ['appointments', 'patients', 'documents'];
	const MODULE_IDS: readonly string[] = PERMISSION_MODULES.map((module) => module.id);
	const PRIMARY = 'cursor-pointer rounded-lg border-0 bg-brand px-4 py-2 font-body text-sm font-medium text-surface transition hover:bg-feature';

	const session = readMockSession(sessionStorage, 'staff');
	if (!session) window.location.replace(signInHref);
	const phone = session?.phone ?? '';
	let compounders = $state(demo ? upgradeDemoCompounders(loadCompounders(localStorage)) : loadCompounders(localStorage));
	const access = $derived(resolveStaff(compounders, phone));
	/** In the demonstration, the numbers that would be let in, so an unknown number knows what to try. */
	const demoNumbers = $derived(compounders.filter((item) => item.active).map((item) => item.phone).join(', '));
	const actionsOf = (module: ModuleId) => PERMISSION_ACTIONS.filter((action) => access.state === 'ok' && can(access.compounder.permissions, module, action));
	const allowed = $derived(access.state === 'ok' ? accessibleModules(access.compounder.permissions) : []);

	/** DEMONSTRATION ONLY: one click adds the number that signed in, so the dashboard can be tried with any number. */
	function registerDemo() {
		const result = registerDemoCompounder(compounders, phone, Date.now());
		if (!result.ok) return;
		compounders = result.list;
		saveCompounders(localStorage, result.list);
	}

	const readHash = () => window.location.hash.replace(/^#/, '');
	let route = $state(readHash());
	let itemsByModule = $state<Partial<Record<ModuleId, WorkspaceItem[]>>>({});

	$effect(() => {
		const onChange = () => (route = readHash());
		window.addEventListener('hashchange', onChange);
		return () => window.removeEventListener('hashchange', onChange);
	});

	/** The area asked for in the address: the overview, an area the person may open, one they may not, or unknown. */
	const view = $derived.by(() => {
		if (!MODULE_IDS.includes(route)) return { kind: 'overview' as const };
		return allowed.includes(route as ModuleId) ? { kind: 'module' as const, module: route as ModuleId } : { kind: 'restricted' as const };
	});

	const activeId = $derived(view.kind === 'module' ? view.module : OVERVIEW);
	const navItems = $derived<NavItem[]>([
		{ id: OVERVIEW, label: text['staff.nav.overview'], icon: 'grid', group: text['staff.group.clinic'] },
		...[...allowed.filter((id) => CLINIC_MODULES.includes(id)), ...allowed.filter((id) => !CLINIC_MODULES.includes(id))].map((id) => ({ id, label: text[`module.${id}`], icon: MODULE_ICONS[id] ?? 'file', group: text[CLINIC_MODULES.includes(id) ? 'staff.group.clinic' : 'staff.group.website'] })),
	]);

	const itemsOf = (module: ModuleId): WorkspaceItem[] => itemsByModule[module] ?? realItems[module]?.map((entry) => ({ ...entry })) ?? sampleItems(module);

	function go(id: string) {
		window.location.hash = id === OVERVIEW ? '' : id;
		route = id === OVERVIEW ? '' : id;
	}

	function signOut() {
		clearMockSession(sessionStorage);
		window.location.assign(signInHref);
	}
</script>

{#if session}
	{#if access.state !== 'ok'}
		<PortalFrame {text} {locale} {homeHref} {langLinks} title={text['staff.title']} {phone} onSignOut={signOut}>
			<div data-staff-state={access.state} class="flex flex-col gap-3 rounded-2xl border border-card-border/40 bg-surface/70 p-6">
				<h2 class="m-0 font-display text-xl font-semibold text-ink">{text[`staff.${access.state}.title`]}</h2>
				<p class="m-0 font-body text-base text-ink">{text[`staff.${access.state}.body`]}</p>
				{#if access.state === 'unknown' && demoNumbers}
					<p data-staff-demo-numbers class="m-0 font-body text-sm text-muted">{fillTemplate(text['staff.unknown.demo'], { numbers: demoNumbers })}</p>
				{/if}
				{#if access.state === 'unknown' && demo}
					<div class="flex flex-col items-start gap-2">
						<button type="button" data-staff-register-demo onclick={registerDemo} class={PRIMARY}>{text['staff.unknown.register']}</button>
						<p class="m-0 font-body text-sm text-muted">{text['staff.unknown.registerNote']}</p>
					</div>
				{/if}
			</div>
		</PortalFrame>
	{:else}
		<PortalFrame {text} {locale} {homeHref} {langLinks} title={text['staff.title']} {phone} displayName={access.compounder.name} dashboard="staff" navName="data-staff-nav" items={navItems} {activeId} onSelect={go} onSignOut={signOut}>
			{#if view.kind === 'restricted'}
				<div data-staff-restricted class="flex flex-col gap-3 rounded-2xl border border-card-border/40 bg-surface/70 p-6">
					<h2 class="m-0 font-display text-xl font-semibold text-ink">{text['staff.restricted.title']}</h2>
					<p class="m-0 font-body text-base text-ink">{text['staff.restricted.body']}</p>
					<div><button type="button" data-staff-back onclick={() => go(OVERVIEW)} class={PRIMARY}>{text['staff.restricted.back']}</button></div>
				</div>
			{:else if view.kind === 'module'}
				{#key view.module}
					<ModuleWorkspace
						module={view.module}
						permissions={access.compounder.permissions}
						{text}
						items={itemsOf(view.module)}
						onItems={(next) => (itemsByModule = { ...itemsByModule, [view.module]: next })}
					/>
				{/key}
			{:else}
				<section data-staff-overview class="flex min-w-0 flex-col gap-4 rounded-2xl border border-card-border/40 bg-surface/70 p-4 xs:p-5">
					<h2 class="m-0 font-display text-lg font-semibold text-ink">{access.compounder.name}</h2>
					<p class="m-0 font-body text-base text-ink">
						{allowed.length > 0 ? fillTemplate(text['staff.overview.access'], { n: formatNumber(allowed.length, locale) }) : text['staff.overview.none']}
					</p>
					{#if allowed.length > 0}<h3 class="m-0 font-display text-base font-semibold text-ink">{text['staff.access.title']}</h3>{/if}
					<ul class="m-0 grid list-none gap-3 p-0">
						{#each allowed as id (id)}
							<li data-staff-access-row={id} class="grid min-w-0 gap-3 rounded-xl bg-mist-light/40 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
								<div class="flex min-w-0 flex-col gap-2">
									<span class="wrap-break-word font-body text-sm font-medium text-ink">{text[`module.${id}`]}</span>
									<span class="flex flex-wrap gap-1.5">
										{#each actionsOf(id) as action (action)}
											<span data-staff-access-action class="rounded-full bg-mist px-2.5 py-0.5 font-body text-xs text-brand">{text[`action.${action}`]}</span>
										{/each}
									</span>
								</div>
								<button type="button" data-staff-access-open onclick={() => go(id)} class="cursor-pointer rounded-lg border border-card-border bg-transparent px-3 py-1.5 font-body text-sm font-medium text-brand transition hover:bg-mist/60">{text['staff.overview.open']}</button>
							</li>
						{/each}
					</ul>
				</section>
			{/if}
		</PortalFrame>
	{/if}
{/if}
