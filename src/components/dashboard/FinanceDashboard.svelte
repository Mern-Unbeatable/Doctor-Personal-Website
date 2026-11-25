<script lang="ts">
	import BarChart from './BarChart.svelte';
	import {
		bySource,
		dailySeries,
		filterRecords,
		monthlySeries,
		periodRange,
		summarize,
		totalOf,
		weeklySeries,
		type IncomeRecord,
		type IncomeSource,
		type Period,
		type SourceFilter,
	} from '../../lib/finance/finance';

	interface Props {
		sources: readonly IncomeSource[];
		/** Every income entry the doctor has made. */
		records: readonly IncomeRecord[];
		/** The currency sign shown before every amount, for example "$". */
		currency: string;
	}

	let { sources, records, currency }: Props = $props();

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
				No income entered yet. Use Add income above and these figures fill in.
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
</div>
