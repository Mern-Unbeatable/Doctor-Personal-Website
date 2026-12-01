<script lang="ts">
	import { formatNumber } from '../../lib/auth-ui/format';
	import type { Snippet } from 'svelte';
	import { fillTemplate } from '../../lib/auth-ui/format';
	import { rememberLanguage } from '../../lib/i18n/preference';
	import { ICON_PATHS } from '../../lib/portal/icons';
	import { clearPhoto, loadPhoto, photoProblem, savePhoto, squarePhoto } from '../../lib/portal/photo';
	import type { NavItem } from '../../lib/portal/nav';
	import type { PortalText } from '../../lib/portal/text';
	import Toaster from '../ui/Toaster.svelte';

	/**
	 * The frame of the patient and compounder dashboards, drawn like the doctor dashboard: a white sidebar with the
	 * person, the menu and Sign out on the left (it can be collapsed to icons), a strip across the top on a phone, and
	 * the page on the mist background.
	 */
	interface Props {
		text: PortalText;
		title: string;
		phone: string;
		/** The name shown in the sidebar. Left out, the phone number is shown. */
		displayName?: string;
		/** Set to the role so tests and styles can find the dashboard. Left out on the "not allowed" screens. */
		dashboard?: string;
		/** The attribute that marks the menu items, so the two dashboards keep their own names. */
		navName?: 'data-portal-nav' | 'data-staff-nav';
		items?: readonly NavItem[];
		activeId?: string;
		/** The public website's home page, in the page's language. */
		homeHref: string;
		/** The same dashboard in each language, for the language switch. */
		langLinks: { en: string; bn: string };
		locale: 'en' | 'bn';
		onSelect?: (id: string) => void;
		onSignOut: () => void;
		/** Given, the language switch changes the language in place instead of loading the other page. */
		onLanguage?: (code: 'en' | 'bn') => void;
		/** The page is exactly the window tall (large screens) and does not scroll; what is inside scrolls instead. */
		lockMain?: boolean;
		children: Snippet;
	}

	let { text, title, phone, displayName, dashboard, navName = 'data-portal-nav', items = [], activeId = '', homeHref, langLinks, locale, onSelect, onSignOut, onLanguage, lockMain = false, children }: Props = $props();

	const LANGUAGES = [
		{ code: 'en', short: 'EN' },
		{ code: 'bn', short: 'বাং' },
	] as const;
	const STORAGE_KEY = 'portal-sidebar';
	const EXPANDED_WIDTH = '18rem';
	const COLLAPSED_WIDTH = '4.75rem';

	function remembered(): boolean {
		try {
			return localStorage.getItem(STORAGE_KEY) === 'collapsed';
		} catch {
			return false;
		}
	}

	let collapsed = $state(remembered());
	/** On a phone the menu is a drawer that slides in from the left, like the doctor dashboard's. */
	let menuOpen = $state(false);
	/** The drawer slides only while it is being opened or closed, never when the window is resized across the breakpoint. */
	let sliding = $state(false);
	function setMenu(open: boolean) {
		sliding = true;
		menuOpen = open;
		setTimeout(() => (sliding = false), 350);
	}

	$effect(() => {
		if (!menuOpen) return;
		const before = document.documentElement.style.overflow;
		document.documentElement.style.overflow = 'hidden';
		return () => (document.documentElement.style.overflow = before);
	});

	/** The big screen has its own sidebar, so the drawer never stays open when the window grows. */
	function closeOnGrow() {
		if (window.matchMedia('(min-width: 64rem)').matches) menuOpen = false;
	}
	let photo = $state<string | null>(null);
	let photoError = $state('');
	let photoInput: HTMLInputElement | undefined = $state();

	$effect(() => {
		photo = loadPhoto(localStorage, phone);
	});

	async function choosePhoto(file: File | undefined) {
		photoError = '';
		if (!file) return;
		const problem = photoProblem(file);
		if (problem) {
			photoError = text[`photo.error.${problem}`];
			return;
		}
		try {
			photo = await squarePhoto(file);
			savePhoto(localStorage, phone, photo);
		} catch {
			photoError = text['photo.error.read'];
		}
		if (photoInput) photoInput.value = '';
	}

	function removePhoto() {
		photo = null;
		clearPhoto(localStorage, phone);
	}

	function toggle() {
		collapsed = !collapsed;
		try {
			localStorage.setItem(STORAGE_KEY, collapsed ? 'collapsed' : 'expanded');
		} catch {
			/* not remembered: it still works for this visit */
		}
	}

	const sidebarWidth = $derived(collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH);
	/** Hides something on a wide screen when the sidebar is collapsed. A phone never collapses. */
	const hideWhenCollapsed = $derived(collapsed ? 'lg:hidden' : '');
</script>

{#snippet icon(name: keyof typeof ICON_PATHS, size = 'size-[1.15rem]')}
	<svg viewBox="0 0 24 24" class="{size} shrink-0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={ICON_PATHS[name]} /></svg>
{/snippet}

<svelte:window onkeydown={(event) => event.key === 'Escape' && menuOpen && setMenu(false)} onresize={closeOnGrow} />

<div data-mock-dashboard={dashboard} style={`--portal-sidebar: ${sidebarWidth}`} class="min-h-dvh lg:grid lg:grid-cols-[var(--portal-sidebar)_minmax(0,1fr)] lg:transition-[grid-template-columns] lg:duration-200">
	{#if items.length > 0}
		<header data-mobile-bar class="sticky top-0 z-20 col-span-full flex items-center justify-between bg-surface px-4 py-3 shadow-[0_6px_20px_rgb(20_20_20/0.06)] lg:hidden">
			<span data-mobile-bar-name class="min-w-0 truncate font-display text-lg font-semibold text-ink">{displayName ?? phone}</span>
			<button
				type="button"
				data-portal-menu-toggle
				aria-haspopup="dialog"
				aria-expanded={menuOpen}
				aria-controls="portal-sidebar"
				onclick={() => setMenu(true)}
				class="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border-0 bg-brand px-3 py-1.5 font-body text-sm font-medium text-surface"
			>
				<svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
				{text['portal.menu']}
			</button>
		</header>
		<button
			type="button"
			data-portal-menu-backdrop
			tabindex={menuOpen ? 0 : -1}
			aria-hidden={!menuOpen}
			aria-label={text['portal.menu.close']}
			onclick={() => setMenu(false)}
			class={[
				'fixed inset-0 z-30 cursor-default border-0 bg-ink/50 p-0 backdrop-blur-[2px] transition-[opacity,visibility] duration-280 ease-[cubic-bezier(0.22,0.61,0.36,1)] motion-reduce:duration-1 lg:hidden',
				menuOpen ? 'visible opacity-100' : 'invisible opacity-0',
			]}
		></button>
	{/if}

	<aside
		id="portal-sidebar"
		data-portal-sidebar
		data-open={menuOpen ? '' : undefined}
		class={[
			'flex min-w-0 flex-col gap-2 bg-surface px-4 pb-4 pt-4',
			'max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-40 max-lg:h-dvh max-lg:w-[min(86vw,20rem)] max-lg:overflow-y-auto max-lg:shadow-[12px_0_40px_rgb(20_20_20/0.25)]',
			sliding && 'max-lg:transition-[translate,transform,visibility] max-lg:duration-280 max-lg:ease-[cubic-bezier(0.22,0.61,0.36,1)] motion-reduce:max-lg:duration-1',
			menuOpen ? 'max-lg:visible max-lg:translate-x-0' : 'max-lg:invisible max-lg:-translate-x-full',
			'lg:sticky lg:top-0 lg:h-dvh lg:overflow-hidden lg:pb-5 lg:shadow-[8px_0_30px_rgb(20_20_20/0.05)]',
			collapsed && 'lg:px-2.5',
		]}
	>
		<div class={['relative flex shrink-0 flex-col items-center gap-1.5 text-center', collapsed && 'lg:gap-3']}>
			<!-- The public website, in the top corner opposite the collapse button (as on the doctor dashboard). -->
			<a
				href={homeHref}
				data-portal-home
				aria-label={text['portal.backToSite']}
				title={text['portal.backToSite']}
				class={['absolute left-0 top-0 grid size-8 place-items-center rounded-lg border border-card-border/50 bg-transparent text-muted no-underline transition hover:bg-mist/60 hover:text-brand', collapsed && 'lg:static']}
			>
				{@render icon('home', 'size-4')}
			</a>
			<button
				type="button"
				data-portal-menu-close
				aria-label={text['portal.menu.close']}
				onclick={() => setMenu(false)}
				class="absolute right-0 top-0 grid size-8 cursor-pointer place-items-center rounded-lg border border-card-border/50 bg-transparent text-muted transition hover:bg-mist/60 hover:text-brand lg:hidden"
			>
				<svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
			</button>
			<button
				type="button"
				data-portal-sidebar-toggle
				aria-expanded={!collapsed}
				aria-label={collapsed ? text['portal.sidebar.expand'] : text['portal.sidebar.collapse']}
				title={collapsed ? text['portal.sidebar.expand'] : text['portal.sidebar.collapse']}
				onclick={toggle}
				class="absolute right-0 top-0 hidden size-8 cursor-pointer items-center justify-center rounded-lg border border-card-border/50 bg-transparent text-muted transition hover:bg-mist/60 hover:text-brand lg:flex {collapsed ? 'lg:static' : ''}"
			>
				{@render icon(collapsed ? 'chevrons-right' : 'chevrons-left', 'size-4')}
			</button>
			<div class="relative shrink-0">
				<button
					type="button"
					data-portal-avatar
					data-has-photo={photo ? 'true' : 'false'}
					title={photo ? text['photo.change'] : text['photo.add']}
					aria-label={photo ? text['photo.change'] : text['photo.add']}
					onclick={() => photoInput?.click()}
					class={['group relative grid size-20 cursor-pointer place-items-center overflow-hidden rounded-full border-0 bg-mist p-0 text-brand ring-4 ring-mist-light transition hover:ring-brand/30', collapsed && 'lg:size-11 lg:ring-2']}
				>
					{#if photo}
						<img src={photo} alt="" class="size-full object-cover" />
					{:else}
						<svg viewBox="0 0 24 24" class={['size-9', collapsed && 'lg:size-5']} fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<circle cx="12" cy="8" r="4"></circle>
							<path d="M4 20a8 8 0 0 1 16 0"></path>
						</svg>
					{/if}
					<span data-photo-hover class="absolute inset-x-0 bottom-0 hidden h-1/3 place-items-center bg-ink/55 text-surface opacity-0 transition-opacity group-hover:opacity-100 lg:grid" aria-hidden="true">
						<svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" /></svg>
					</span>
				</button>
				{#if photo}
					<button type="button" data-photo-remove aria-label={text['photo.remove']} title={text['photo.remove']} onclick={removePhoto} class="absolute -bottom-0.5 -left-0.5 grid size-6 cursor-pointer place-items-center rounded-full border-2 border-surface bg-surface p-0 text-muted shadow-sm transition hover:bg-red-50 hover:text-red-700 max-lg:size-5 {collapsed ? 'lg:hidden' : ''}"><svg viewBox="0 0 24 24" class="size-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
				{/if}
				<input bind:this={photoInput} data-photo-input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" tabindex="-1" onchange={(event) => choosePhoto(event.currentTarget.files?.[0])} />
			</div>
			<div class={['min-w-0 leading-tight', hideWhenCollapsed]}>
				<p class="m-0 wrap-break-word font-display text-lg font-semibold text-ink">{displayName ?? phone}</p>
				<p data-portal-role class="m-0 wrap-break-word text-sm text-muted">{title}</p>
				{#if photoError}<p data-photo-error role="alert" class="m-0 mt-1 text-xs font-medium text-ink">{photoError}</p>{/if}
			</div>
		</div>

		{#if items.length > 0}
			<nav aria-label={text['portal.menu']} class="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
				<ul class="m-0 flex list-none flex-col gap-0.5 p-0 lg:h-full">
					{#each items as item, index (item.id)}
						{#if item.group && item.group !== items[index - 1]?.group}
							<li data-portal-group class={['shrink-0 px-3 pb-0.5 text-[0.68rem] font-medium uppercase tracking-wider text-muted', index > 0 ? 'lg:mt-2' : '', hideWhenCollapsed]}>{item.group}</li>
							{#if collapsed && index > 0}<li aria-hidden="true" class="mx-3 my-1 hidden border-t border-line lg:block"></li>{/if}
						{/if}
						<li class="shrink-0 lg:max-h-13 lg:flex-1">
							<button
								type="button"
								{...{ [navName]: item.id }}
								title={item.label}
								aria-label={item.label}
								aria-current={activeId === item.id ? 'page' : undefined}
								onclick={() => {
									setMenu(false);
									onSelect?.(item.id);
								}}
								class={[
									'relative flex w-full lg:h-full cursor-pointer items-center gap-3 rounded-xl border-0 px-3 py-1.25 text-left font-body text-[0.92rem] transition lg:py-0.5',
									collapsed && 'lg:justify-center lg:px-0',
									activeId === item.id ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60',
								]}
							>
								<span>{@render icon(item.icon)}</span>
								<span data-portal-label class={['whitespace-nowrap', hideWhenCollapsed]}>{item.label}</span>
								{#if item.badge}
									<span data-badge class={['grid min-w-5 place-items-center rounded-full bg-feature px-1.5 text-xs leading-5 text-surface ml-auto', collapsed && 'lg:absolute lg:right-1 lg:top-0.5 lg:ml-0 lg:min-w-4 lg:px-1 lg:text-[0.65rem] lg:leading-4']}>{formatNumber(item.badge, locale)}</span>
								{/if}
							</button>
						</li>
					{/each}
				</ul>
			</nav>
		{/if}

		<div class="flex shrink-0 flex-col items-stretch gap-2.5 border-t border-line pt-4">
			<div class={['flex min-w-0 flex-col items-center gap-2', hideWhenCollapsed]}>
				<div role="group" aria-label={text['portal.language']} class="inline-flex w-fit items-center rounded-lg border border-brand-soft p-0.5 text-sm">
					{#each LANGUAGES as language (language.code)}
						{#if language.code === locale}
							<span lang={language.code} aria-current="true" data-portal-lang-current={language.code} class="rounded-md bg-brand px-2.5 py-1.5 font-medium leading-none text-surface">{language.short}</span>
						{:else}
							<a href={langLinks[language.code]} hreflang={language.code} lang={language.code} data-portal-lang={language.code} onclick={(event) => {
								rememberLanguage(language.code);
								// A plain click switches in place; a click with a key held (a new tab) opens the page.
								if (!onLanguage || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
								event.preventDefault();
								onLanguage(language.code);
							}} class="rounded-md px-2.5 py-1.5 leading-none text-ink no-underline transition hover:bg-brand-soft/15">{language.short}</a>
						{/if}
					{/each}
				</div>
			</div>
			<button
				type="button"
				data-mock-sign-out
				title={text['portal.signOut']}
				aria-label={text['portal.signOut']}
				onclick={onSignOut}
				class="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-card-border bg-transparent px-3 py-1.5 font-body text-[0.92rem] font-medium text-brand transition hover:bg-mist/60"
			>
				<span>{@render icon('logout')}</span>
				<span class={hideWhenCollapsed}>{text['portal.signOut']}</span>
			</button>
		</div>
	</aside>

	<main data-portal-main class={['min-w-0 p-4 xs:p-5 lg:p-10', lockMain && 'lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto']}>
		<div class={['flex min-w-0 flex-col gap-5', lockMain && 'lg:min-h-0 lg:flex-1']}>
			<header class="flex flex-col gap-1">
				<h1 data-portal-title class="m-0 wrap-break-word font-display text-[clamp(1.5rem,3vw,2.25rem)] font-semibold leading-tight text-ink">{items.find((item) => item.id === activeId)?.label ?? title}</h1>
				<p class="m-0 wrap-break-word font-body text-sm text-muted">{fillTemplate(text['portal.signedInAs'], { phone })}</p>
			</header>
			{@render children()}
		</div>
	</main>
</div>

<Toaster closeLabel={text['toast.close']} />
