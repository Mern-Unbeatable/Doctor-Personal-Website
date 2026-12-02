<script lang="ts">
	import BarChart from './BarChart.svelte';
	import { PAGE_SIZE, clampPage, pageCount, pageItems, pageRange } from '../../lib/dashboard/pagination';
	import {
		bySource,
		dailySeries,
		filterPayments,
		filterRecords,
		monthlySeries,
		paymentTotals,
		paymentsByHospital,
		periodRange,
		summarize,
		totalOf,
		weeklySeries,
		type IncomeRecord,
		type IncomeSource,
		type PaymentRecord,
		type Period,
		type SourceFilter,
	} from '../../lib/finance/finance';

	interface Props {
		sources: readonly IncomeSource[];
		/** Every income entry the doctor has made. */
		records: readonly IncomeRecord[];
		/** The currency sign shown before every amount, for example "৳". */
		currency: string;
		/** The payments compounders recorded, with the hospital charge taken off. */
		payments?: readonly PaymentRecord[];
	}

	let { sources, records, currency, payments = [] }: Props = $props();

	const PERIODS: readonly { id: Period; label: string }[] = [
		{ id: 'today', label: 'Today' },
		{ id: 'week', label: 'Last 7 days' },
		{ id: 'month', label: 'This month' },
	];
	const FIELD =
		'rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-2.5 font-body text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20';

	const today = new Date();

	let chamber = $state<SourceFilter>('all');
	let period = $state<Period>('month');

	const numbers = new Intl.NumberFormat('en-US');
	const money = (value: number) => `${currency}${numbers.format(value)}`;
	const dayLabel = (key: string) => String(Number(key.slice(8)));
	const shortDate = (key: string) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${key}T00:00:00Z`));
	const monthLabel = (key: string) => new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(new Date(`${key}-01T00:00:00Z`));

	const visible = $derived(filterRecords(records, chamber));
	const shownSources = $derived(chamber === 'all' ? sources : sources.filter((source) => source.id === chamber));
	const summary = $derived(summarize(visible, today));
	const range = $derived(periodRange(period, today));
	const rows = $derived(bySource(visible, shownSources, range));
	const total = $derived(totalOf(visible.filter((record) => record.date >= range.from && record.date <= range.to)));
	const periodText = $derived(range.from === range.to ? shortDate(range.from) : `${shortDate(range.from)} - ${shortDate(range.to)}`);

	// What compounders collected, hospital by hospital, in the period chosen below.
	const periodPayments = $derived(filterPayments(payments, chamber, range));
	const collected = $derived(paymentTotals(periodPayments));
	const hospitals = $derived(paymentsByHospital(payments, shownSources, range));
	const longDate = (key: string) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${key}T00:00:00Z`));

	// Each hospital has its own page of collections: six rows, then a pager.
	let pageOf = $state<Record<string, number>>({});
	const pageFor = (id: string, total: number) => clampPage(pageOf[id] ?? 1, pageCount(total));
	const rowsOnPage = (id: string, all: readonly PaymentRecord[]) => all.slice((pageFor(id, all.length) - 1) * PAGE_SIZE, pageFor(id, all.length) * PAGE_SIZE);
	const goTo = (id: string, page: number) => (pageOf = { ...pageOf, [id]: page });
	const PAGER_BUTTON = 'grid h-9 min-w-9 cursor-pointer place-items-center rounded-lg border px-2.5 font-body text-sm transition';

	const cards = $derived([
		{ id: 'today', label: "Today's income", value: summary.today },
		{ id: 'week', label: 'Weekly income', value: summary.week },
		{ id: 'month', label: 'Monthly income', value: summary.month },
	]);
</script>

<div data-finance class="flex min-w-0 flex-col gap-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<label class="flex flex-col gap-1.5">
			<span class="font-body text-sm font-medium text-ink">Chamber</span>
			<select data-finance-chamber bind:value={chamber} class="{FIELD} min-w-56">
				<option value="all">All chambers</option>
				{#each sources as source (source.id)}
					<option value={source.id}>{source.name}</option>
				{/each}
			</select>
		</label>
		{#if records.length === 0}
			<p data-finance-empty-note class="m-0 rounded-full bg-mist px-4 py-1.5 font-body text-sm text-brand">
				No income entered yet. Add income above, or a compounder's collections will fill these figures in.
			</p>
		{/if}
	</div>

	<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
		{#each cards as card (card.id)}
			<div data-finance-card={card.id} class="flex flex-col gap-1 rounded-2xl bg-feature p-5 text-surface">
				<span class="font-body text-sm text-surface/85">{card.label}</span>
				<span data-finance-amount class="font-display text-3xl font-semibold leading-tight">{money(card.value)}</span>
			</div>
		{/each}
	</div>

	<div class="grid grid-cols-1 gap-4 min-[1200px]:grid-cols-2">
		<BarChart name="daily" title="Daily income (last 14 days)" bars={dailySeries(visible, today).map((point) => ({ key: point.key, label: dayLabel(point.key), value: point.value }))} format={money} />
		<BarChart name="weekly" title="Weekly income (last 8 weeks)" bars={weeklySeries(visible, today).map((point) => ({ key: point.key, label: shortDate(point.key), value: point.value }))} format={money} />
		<BarChart name="monthly" title="Monthly income (last 6 months)" bars={monthlySeries(visible, today).map((point) => ({ key: point.key, label: monthLabel(point.key), value: point.value }))} format={money} />
		<BarChart
			name="chambers"
			title={`Income by chamber (${periodText})`}
			orientation="horizontal"
			bars={rows.map((row) => ({ key: row.id, label: row.name, value: row.income }))}
			format={money}
		/>
	</div>

	<section class="flex min-w-0 flex-col gap-4 rounded-2xl border border-card-border/40 bg-mist-light/30 p-4 xs:p-5" aria-label="Income by chamber">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2 class="m-0 font-display text-lg font-semibold text-ink">Chamber-wise income</h2>
			<div role="group" aria-label="Reporting period" class="flex flex-wrap gap-2">
				{#each PERIODS as item (item.id)}
					<button
						type="button"
						data-finance-period-tab={item.id}
						aria-pressed={period === item.id}
						onclick={() => (period = item.id)}
						class="cursor-pointer rounded-full border border-card-border/50 bg-transparent px-3.5 py-1.5 font-body text-sm text-ink transition hover:bg-mist/50 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-surface"
					>
						{item.label}
					</button>
				{/each}
			</div>
		</div>

		<div class="min-w-0 overflow-x-auto">
			<table data-finance-table class="w-full border-collapse sm:min-w-120 text-left font-body text-sm text-ink">
				<thead>
					<tr class="text-[0.68rem] uppercase tracking-normal text-muted sm:text-xs sm:tracking-wider">
						<th scope="col" class="px-2 py-2 font-medium sm:px-3">Chamber</th>
						<th scope="col" class="px-2 py-2 text-right font-medium sm:px-3">Consultations</th>
						<th scope="col" class="px-2 py-2 text-right font-medium sm:px-3">Income</th>
						<th scope="col" class="hidden px-3 py-2 font-medium sm:table-cell">Reporting period</th>
					</tr>
				</thead>
				<tbody>
					{#each rows as row (row.id)}
						<tr data-finance-row data-source={row.id} class="border-t border-line/60">
							<th scope="row" class="px-2 py-3 font-medium sm:px-3">{row.name}</th>
							<td data-finance-consultations class="px-2 py-3 text-right sm:px-3">{numbers.format(row.consultations)}</td>
							<td data-finance-income class="px-2 py-3 text-right sm:px-3">{money(row.income)}</td>
							<td data-finance-period class="hidden px-3 py-3 text-muted sm:table-cell">{periodText}</td>
						</tr>
					{/each}
				</tbody>
				<tfoot>
					<tr data-finance-total class="border-t-2 border-line font-semibold">
						<th scope="row" class="px-2 py-3 sm:px-3">{chamber === 'all' ? 'All chambers' : 'Total'}</th>
						<td data-finance-consultations class="px-2 py-3 text-right sm:px-3">{numbers.format(total.consultations)}</td>
						<td data-finance-income class="px-2 py-3 text-right sm:px-3">{money(total.income)}</td>
						<td class="hidden px-3 py-3 text-muted sm:table-cell">{periodText}</td>
					</tr>
				</tfoot>
			</table>
		</div>
	</section>

	<section data-finance-collections class="flex min-w-0 flex-col gap-4 rounded-2xl border border-card-border/40 bg-mist-light/30 p-4 xs:p-5" aria-label="Patient collections">
		<div class="flex flex-col gap-1">
			<h2 class="m-0 font-display text-lg font-semibold text-ink">Patient collections</h2>
			<p class="m-0 font-body text-sm text-muted">
				What the compounders collected from patients, with the hospital charge taken off. {periodText}{chamber === 'all' ? '' : ', this chamber only'}.
			</p>
		</div>

		<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
			<div data-collections-card="collected" class="flex flex-col gap-1 rounded-2xl bg-feature p-4 text-surface">
				<span class="font-body text-sm text-surface/85">Total collected</span>
				<span data-collections-amount class="font-display text-2xl font-semibold leading-tight">{money(collected.collected)}</span>
			</div>
			<div data-collections-card="charge" class="flex flex-col gap-1 rounded-2xl bg-surface p-4 text-ink">
				<span class="font-body text-sm text-muted">Hospital charges</span>
				<span data-collections-amount class="font-display text-2xl font-semibold leading-tight">{money(collected.charge)}</span>
			</div>
			<div data-collections-card="net" class="flex flex-col gap-1 rounded-2xl bg-brand p-4 text-surface">
				<span class="font-body text-sm text-surface/85">Net amount</span>
				<span data-collections-amount class="font-display text-2xl font-semibold leading-tight">{money(collected.net)}</span>
			</div>
		</div>

		{#if hospitals.length === 0}
			<p data-collections-empty class="m-0 rounded-xl border border-dashed border-card-border/60 px-4 py-6 text-center font-body text-sm text-muted">
				No collections in this period. When a compounder records a patient's payment it appears here at once, under its hospital.
			</p>
		{/if}

		{#each hospitals as group (group.id)}
			<div data-collections-hospital data-source={group.id} class="flex min-w-0 flex-col gap-3 rounded-2xl border border-card-border/40 bg-surface/70 p-3 xs:p-4">
				<div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
					<h3 data-collections-hospital-name class="m-0 font-display text-base font-semibold text-ink">{group.name}</h3>
					<p data-collections-hospital-total class="m-0 font-body text-sm text-muted">
						{numbers.format(group.count)} {group.count === 1 ? 'patient' : 'patients'} &middot; Collected <strong class="text-ink">{money(group.collected)}</strong> &middot; Charge <strong class="text-ink">{money(group.charge)}</strong> &middot; Net <strong class="text-ink">{money(group.net)}</strong>
					</p>
				</div>
				<!-- A table from 640px up; on a phone every collection is a card with its three amounts side by side. -->
				<div class="min-w-0 sm:overflow-x-auto">
					<table class="block w-full border-collapse text-left font-body text-sm text-ink sm:table sm:min-w-160">
						<thead class="sr-only sm:not-sr-only sm:table-header-group">
							<tr class="text-xs uppercase tracking-wider text-muted">
								<th scope="col" class="px-3 py-2 font-medium">Date</th>
								<th scope="col" class="px-3 py-2 font-medium">Patient</th>
								<th scope="col" class="px-3 py-2 font-medium">Recorded by</th>
								<th scope="col" class="px-3 py-2 text-right font-medium">Collected</th>
								<th scope="col" class="px-3 py-2 text-right font-medium">Charge</th>
								<th scope="col" class="px-3 py-2 text-right font-medium">Net</th>
							</tr>
						</thead>
						<tbody class="block sm:table-row-group">
							{#each rowsOnPage(group.id, group.rows) as row (row.id)}
								<tr data-collection-row class="grid grid-cols-3 gap-x-2 gap-y-2 border-t border-line/60 py-3 sm:table-row sm:py-0">
									<td class="order-2 col-span-3 text-xs text-muted sm:table-cell sm:px-3 sm:py-3 sm:text-sm sm:whitespace-nowrap sm:text-ink sm:order-none">{longDate(row.date)}<span data-collection-by-short class="sm:hidden"> &middot; {row.compounderName}</span></td>
									<th scope="row" class="order-1 col-span-3 flex min-w-0 flex-col font-medium sm:table-cell sm:px-3 sm:py-3">
										<span data-collection-patient class="block wrap-break-word">{row.patientName}</span>
										{#if row.patientPhone}<span class="block text-xs font-normal text-muted">{row.patientPhone}</span>{/if}
									</th>
									<td data-collection-by class="hidden px-3 py-3 text-muted sm:table-cell">{row.compounderName}</td>
									<td data-collection-amount class="order-3 flex flex-col sm:table-cell sm:px-3 sm:py-3 sm:text-right"><span class="text-[0.68rem] uppercase tracking-wide text-muted sm:hidden">Collected</span>{money(row.amount)}</td>
									<td data-collection-charge class="order-4 flex flex-col sm:table-cell sm:px-3 sm:py-3 sm:text-right"><span class="text-[0.68rem] uppercase tracking-wide text-muted sm:hidden">Charge</span>{money(row.charge)}</td>
									<td data-collection-net class="order-5 flex flex-col font-medium sm:table-cell sm:px-3 sm:py-3 sm:text-right"><span class="text-[0.68rem] uppercase tracking-wide text-muted sm:hidden">Net</span>{money(row.net)}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				{#if group.rows.length > PAGE_SIZE}
					{@const pages = pageCount(group.rows.length)}
					{@const current = pageFor(group.id, group.rows.length)}
					{@const range = pageRange(current, group.rows.length)}
					<div class="flex flex-wrap items-center justify-between gap-3">
						<p data-collections-count class="m-0 font-body text-sm text-muted">Showing {range.from} - {range.to} of {range.total}</p>
						<nav data-collections-pager aria-label="Pagination for {group.name}" class="flex flex-wrap items-center gap-1.5">
							<button type="button" aria-label="Previous page" disabled={current === 1} onclick={() => goTo(group.id, current - 1)} class="{PAGER_BUTTON} border-card-border/50 bg-transparent text-ink hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent">Prev</button>
							{#each pageItems(current, pages) as item, index (index)}
								{#if item === 'gap'}
									<span aria-hidden="true" class="grid h-9 min-w-6 place-items-center text-sm text-muted">…</span>
								{:else}
									<button type="button" aria-label="Page {item}" aria-current={item === current ? 'page' : undefined} onclick={() => goTo(group.id, item)} class="{PAGER_BUTTON} {item === current ? 'border-brand bg-brand text-surface' : 'cursor-pointer border-card-border/50 bg-transparent text-ink hover:bg-mist/60'}">{item}</button>
								{/if}
							{/each}
							<button type="button" aria-label="Next page" disabled={current === pages} onclick={() => goTo(group.id, current + 1)} class="{PAGER_BUTTON} border-card-border/50 bg-transparent text-ink hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent">Next</button>
						</nav>
					</div>
				{/if}
			</div>
		{/each}
	</section>
</div>
