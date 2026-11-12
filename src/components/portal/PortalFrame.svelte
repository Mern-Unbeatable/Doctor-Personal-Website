<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fillTemplate } from '../../lib/auth-ui/format';
	import type { NavItem } from '../../lib/portal/nav';
	import type { PortalText } from '../../lib/portal/text';

	/**
	 * The frame of the patient and compounder dashboards, drawn like the doctor dashboard: a white sidebar with the
	 * person, the menu and Sign out on the left (a strip across the top on a phone), the page on the mist background.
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
		children: Snippet;
	}

	let { text, title, phone, displayName, dashboard, navName = 'data-portal-nav', items = [], activeId = '', homeHref, langLinks, locale, onSelect, onSignOut, children }: Props = $props();

	const LANGUAGES = [
		{ code: 'en', short: 'EN' },
		{ code: 'bn', short: 'বাং' },
	] as const;
</script>

<div data-mock-dashboard={dashboard} class="min-h-dvh lg:grid lg:grid-cols-[18rem_minmax(0,1fr)]">
	<aside
		data-portal-sidebar
		class="flex min-w-0 flex-col gap-3 bg-surface px-4 pb-4 pt-4 shadow-[0_6px_20px_rgb(20_20_20/0.06)] lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:pb-5 lg:shadow-[8px_0_30px_rgb(20_20_20/0.05)]"
	>
		<div class="flex items-center gap-3 lg:flex-col lg:gap-1.5 lg:text-center">
			<span class="grid size-12 shrink-0 place-items-center rounded-full bg-mist text-brand ring-4 ring-mist-light lg:size-20" aria-hidden="true">
				<svg viewBox="0 0 24 24" class="size-6 lg:size-9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
					<circle cx="12" cy="8" r="4"></circle>
					<path d="M4 20a8 8 0 0 1 16 0"></path>
				</svg>
			</span>
			<div class="min-w-0 flex-1 leading-tight lg:flex-none">
				<p class="m-0 wrap-break-word font-display text-lg font-semibold text-ink">{displayName ?? phone}</p>
				<p class="m-0 wrap-break-word text-sm text-muted">{title}</p>
			</div>
		</div>

		{#if items.length > 0}
			<nav aria-label={text['portal.menu']} class="min-w-0 lg:flex-1">
				<ul class="m-0 flex list-none gap-1.5 overflow-x-auto p-0 pb-1 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0">
					{#each items as item (item.id)}
						<li class="shrink-0">
							<button
								type="button"
								{...{ [navName]: item.id }}
								aria-current={activeId === item.id ? 'page' : undefined}
								onclick={() => onSelect?.(item.id)}
								class={[
									'flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border-0 px-3 py-2 text-left font-body text-[0.92rem] transition lg:py-[7px]',
									activeId === item.id ? 'bg-brand font-medium text-surface' : 'bg-transparent text-ink hover:bg-mist/60',
								]}
							>
								<span class="whitespace-nowrap">{item.label}</span>
								{#if item.badge}
									<span data-badge class="grid min-w-5 place-items-center rounded-full bg-feature px-1.5 text-xs leading-5 text-surface">{item.badge}</span>
								{/if}
							</button>
						</li>
					{/each}
				</ul>
			</nav>
		{/if}

		<div class="flex flex-wrap items-center gap-2 lg:flex-col lg:items-stretch">
			<div role="group" aria-label={text['portal.language']} class="inline-flex w-fit items-center self-start rounded-lg lg:self-center border border-brand-soft p-0.5 text-sm">
				{#each LANGUAGES as language (language.code)}
					{#if language.code === locale}
						<span lang={language.code} aria-current="true" data-portal-lang-current={language.code} class="rounded-md bg-brand px-2.5 py-1.5 font-medium leading-none text-surface">{language.short}</span>
					{:else}
						<a href={langLinks[language.code]} hreflang={language.code} lang={language.code} data-portal-lang={language.code} class="rounded-md px-2.5 py-1.5 leading-none text-ink no-underline transition hover:bg-brand-soft/15">{language.short}</a>
					{/if}
				{/each}
			</div>
			<a href={homeHref} data-portal-home class="rounded-xl px-3 py-2 text-center font-body text-[0.92rem] text-brand no-underline transition hover:bg-mist/60">{text['portal.backToSite']}</a>
			<button type="button" data-mock-sign-out onclick={onSignOut} class="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-card-border bg-transparent px-3 py-2 font-body text-[0.92rem] font-medium text-brand transition hover:bg-mist/60">{text['portal.signOut']}</button>
		</div>
	</aside>

	<main data-portal-main class="min-w-0 p-4 xs:p-5 lg:p-10">
		<div class="flex min-w-0 flex-col gap-5">
			<header class="flex flex-col gap-1">
				<h1 data-portal-title class="m-0 wrap-break-word font-display text-[clamp(1.5rem,3vw,2.25rem)] font-semibold leading-tight text-ink">{title}</h1>
				<p class="m-0 wrap-break-word font-body text-sm text-muted">{fillTemplate(text['portal.signedInAs'], { phone })}</p>
			</header>
			{@render children()}
		</div>
	</main>
</div>
