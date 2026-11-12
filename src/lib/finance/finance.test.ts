import { describe, expect, test } from 'vitest';
import { CHAMBERS, ONLINE_SCHEDULE } from '../chambers/content';
import {
	GENERATION_DAYS,
	bySource,
	buildSampleIncome,
	dailySeries,
	filterRecords,
	monthlySeries,
	parseAmount,
	periodRange,
	summarize,
	totalOf,
	weeklySeries,
	type IncomeRecord,
	type IncomeSource,
} from './finance';

const SOURCES: IncomeSource[] = [
	{ id: 'popular-clinic', name: 'Popular Clinic', fee: 70, schedule: CHAMBERS[0]!.schedule },
	{ id: 'online', name: 'Online video', fee: 50, schedule: ONLINE_SCHEDULE },
];
// Thursday 12 November 2026
const TODAY = new Date(2026, 10, 12);
const weekday = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

const record = (date: string, source: string, consultations: number, income: number): IncomeRecord => ({ date, source, consultations, income });

describe('amounts', () => {
	test('parseAmount reads the number out of a price with a currency sign', () => {
		expect(parseAmount('$70')).toBe(70);
		expect(parseAmount('$1,250')).toBe(1250);
		expect(parseAmount('45')).toBe(45);
		expect(parseAmount('free')).toBe(0);
		expect(parseAmount('')).toBe(0);
	});
});

describe('sample income (demonstration data)', () => {
	const records = buildSampleIncome(TODAY, SOURCES);

	test('covers the last days up to and including today, and nothing after', () => {
		const dates = records.map((r) => r.date).sort();
		expect(dates.at(-1)! <= '2026-11-12').toBe(true);
		expect(dates[0]! >= '2026-05-17').toBe(true);
		expect(GENERATION_DAYS).toBeGreaterThanOrEqual(120);
	});

	test('a source has income only on the days it is open', () => {
		for (const r of records.filter((x) => x.source === 'popular-clinic')) expect(CHAMBERS[0]!.schedule.days, r.date).toContain(weekday(r.date));
		expect(records.some((r) => r.source === 'online')).toBe(true);
	});

	test('income is the number of consultations times the fee', () => {
		for (const r of records) {
			const fee = SOURCES.find((s) => s.id === r.source)!.fee;
			expect(r.consultations).toBeGreaterThanOrEqual(1);
			expect(r.consultations).toBeLessThanOrEqual(12);
			expect(r.income).toBe(r.consultations * fee);
		}
	});

	test('the same day always gives the same numbers, and different days differ', () => {
		expect(buildSampleIncome(TODAY, SOURCES)).toEqual(records);
		const counts = new Set(records.filter((r) => r.source === 'online').map((r) => r.consultations));
		expect(counts.size).toBeGreaterThan(2);
	});
});

describe('summary cards', () => {
	const records = [
		record('2026-11-12', 'a', 2, 100), // today
		record('2026-11-11', 'a', 1, 50), // yesterday
		record('2026-11-06', 'a', 1, 30), // 6 days ago: still in the last 7 days
		record('2026-11-05', 'a', 1, 20), // 7 days ago: not in the week, still this month
		record('2026-10-31', 'a', 1, 10), // last month
	];

	test('today, the last 7 days and the month so far', () => {
		expect(summarize(records, TODAY)).toEqual({ today: 100, week: 180, month: 200 });
	});

	test('no records gives zeros', () => {
		expect(summarize([], TODAY)).toEqual({ today: 0, week: 0, month: 0 });
	});
});

describe('filter and totals', () => {
	const records = [record('2026-11-12', 'a', 2, 100), record('2026-11-12', 'b', 3, 150)];

	test('all keeps everything, a source keeps only its own', () => {
		expect(filterRecords(records, 'all')).toHaveLength(2);
		expect(filterRecords(records, 'b')).toEqual([records[1]]);
		expect(filterRecords(records, 'nobody')).toEqual([]);
	});

	test('totalOf adds consultations and income', () => {
		expect(totalOf(records)).toEqual({ consultations: 5, income: 250 });
		expect(totalOf([])).toEqual({ consultations: 0, income: 0 });
	});
});

describe('chart series', () => {
	const records = buildSampleIncome(TODAY, SOURCES);

	test('daily: 14 days ending today, one value per day', () => {
		const series = dailySeries(records, TODAY);
		expect(series).toHaveLength(14);
		expect(series[0]!.key).toBe('2026-10-30');
		expect(series.at(-1)!.key).toBe('2026-11-12');
		const todayValue = totalOf(records.filter((r) => r.date === '2026-11-12')).income;
		expect(series.at(-1)!.value).toBe(todayValue);
	});

	test('weekly: 8 buckets of 7 days, the last one ends today', () => {
		const series = weeklySeries(records, TODAY);
		expect(series).toHaveLength(8);
		expect(series.at(-1)!.key).toBe('2026-11-06');
		expect(series.at(-1)!.value).toBe(summarize(records, TODAY).week);
		const lastSeven = records.filter((r) => r.date >= '2026-10-30' && r.date <= '2026-11-05');
		expect(series.at(-2)!.value).toBe(totalOf(lastSeven).income);
	});

	test('monthly: 6 calendar months, the last one is the month so far', () => {
		const series = monthlySeries(records, TODAY);
		expect(series.map((p) => p.key)).toEqual(['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']);
		expect(series.at(-1)!.value).toBe(summarize(records, TODAY).month);
	});

	test('a source filter narrows every series', () => {
		const online = filterRecords(records, 'online');
		expect(dailySeries(online, TODAY).reduce((sum, p) => sum + p.value, 0)).toBeLessThan(dailySeries(records, TODAY).reduce((sum, p) => sum + p.value, 0));
	});
});

describe('reporting period and the table by source', () => {
	test('periodRange gives the first and last day of today, the last 7 days and the month so far', () => {
		expect(periodRange('today', TODAY)).toEqual({ from: '2026-11-12', to: '2026-11-12' });
		expect(periodRange('week', TODAY)).toEqual({ from: '2026-11-06', to: '2026-11-12' });
		expect(periodRange('month', TODAY)).toEqual({ from: '2026-11-01', to: '2026-11-12' });
	});

	test('every source has a row, with zero when it had nothing, and the rows add up to the total', () => {
		const records = [record('2026-11-12', 'popular-clinic', 2, 140)];
		const rows = bySource(records, SOURCES, periodRange('month', TODAY));
		expect(rows.map((r) => r.id)).toEqual(['popular-clinic', 'online']);
		expect(rows[0]).toMatchObject({ consultations: 2, income: 140 });
		expect(rows[1]).toMatchObject({ consultations: 0, income: 0 });
	});

	test('records outside the period are left out', () => {
		const records = [record('2026-11-12', 'online', 1, 50), record('2026-10-12', 'online', 4, 200)];
		const rows = bySource(records, SOURCES, periodRange('month', TODAY));
		expect(rows.find((r) => r.id === 'online')).toMatchObject({ consultations: 1, income: 50 });
	});
});
