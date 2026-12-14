import { describe, expect, test } from 'vitest';
import {
	bySource,
	collectionBody,
	collectionList,
	financeParams,
	notePreview,
	financeSnapshot,
	filterPayments,
	NO_PAYMENTS,
	paymentIncome,
	paymentsByHospital,
	paymentTotals,
	dailySeries,
	filterRecords,
	monthlySeries,
	ONLINE_SOURCE_ID,
	ONLINE_SOURCE_NAME,
	parseAmount,
	periodRange,
	sourcesFor,
	summarize,
	totalOf,
	weeklySeries,
	type IncomeRecord,
	type IncomeSource,
	type PaymentRecord,
} from './finance';

const SOURCES: IncomeSource[] = [
	{ id: 'popular-clinic', name: 'Popular Clinic' },
	{ id: 'online', name: 'Online video' },
];
// Thursday 12 November 2026
const TODAY = new Date(2026, 10, 12);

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

describe('the places income is kept for', () => {
	const chambers = [{ id: 'popular-clinic', name: 'Popular Clinic' }];

	test('every chamber, then the online clinic', () => {
		expect(sourcesFor(chambers, ONLINE_SOURCE_NAME, [])).toEqual([{ id: 'popular-clinic', name: 'Popular Clinic' }, { id: ONLINE_SOURCE_ID, name: 'Online video' }]);
	});

	test('a place that was removed keeps its entries, named as it was saved', () => {
		const entries = [{ source: 'old-chamber', sourceName: 'Old Chamber' }, { source: 'old-chamber', sourceName: 'Old Chamber' }, { source: 'popular-clinic', sourceName: 'Popular Clinic' }];
		const sources = sourcesFor(chambers, ONLINE_SOURCE_NAME, entries);
		expect(sources.map((source) => source.id)).toEqual(['popular-clinic', 'online', 'old-chamber']);
		expect(sources.at(-1)!.name).toBe('Old Chamber');
	});

	test('an entry with no saved name falls back to its id', () => {
		expect(sourcesFor([], ONLINE_SOURCE_NAME, [{ source: 'gone' }]).at(-1)!.name).toBe('gone');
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

/** An entry for each of the last 60 days at both places, with figures that differ from day to day. */
const buildEntries = (): IncomeRecord[] =>
	Array.from({ length: 60 }, (_, back) => {
		const date = new Date(Date.UTC(2026, 10, 12 - back)).toISOString().slice(0, 10);
		return SOURCES.map((source, index) => record(date, source.id, 2 + ((back + index) % 5), (2 + ((back + index) % 5)) * (index === 0 ? 70 : 50)));
	}).flat();

describe('chart series', () => {
	const records = buildEntries();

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

describe('patient collections', () => {
	const row = (over: Partial<PaymentRecord>): PaymentRecord => ({
		id: 'p1',
		date: '2026-12-02',
		source: 'popular-clinic',
		hospital: 'Popular Clinic',
		patientName: 'Stacy Mitchell',
		patientPhone: '',
		amount: 1000,
		charge: 200,
		net: 800,
		compounderName: 'Nadia',
		note: '',
		createdAt: 1,
		...over,
	});
	const rows = [
		row({ id: 'a', amount: 1000, charge: 200, net: 800, createdAt: 1 }),
		row({ id: 'b', amount: 500, charge: 100, net: 400, createdAt: 2 }),
		row({ id: 'c', source: 'city', hospital: 'City Hospital', date: '2026-12-01', amount: 300, charge: 0, net: 300 }),
		row({ id: 'd', source: 'popular-clinic', date: '2026-11-01', amount: 100, charge: 10, net: 90 }),
	];
	const sources = [
		{ id: 'popular-clinic', name: 'Popular Clinic' },
		{ id: 'city', name: 'City Hospital' },
		{ id: 'empty', name: 'Nothing here' },
	];

	test('collected, hospital charges and net are added up to the cent', () => {
		expect(paymentTotals(rows)).toEqual({ count: 4, collected: 1900, charge: 310, net: 1590 });
		expect(paymentTotals([row({ amount: 0.3, charge: 0.1, net: 0.2 }), row({ amount: 0.6, charge: 0.2, net: 0.4 })])).toEqual({ count: 2, collected: 0.9, charge: 0.3, net: 0.6 });
		expect(paymentTotals([])).toEqual(NO_PAYMENTS);
	});

	test('a hospital and a period pick out the payments', () => {
		expect(filterPayments(rows, 'popular-clinic').map((item) => item.id)).toEqual(['a', 'b', 'd']);
		expect(filterPayments(rows, 'all', { from: '2026-12-01', to: '2026-12-31' }).map((item) => item.id)).toEqual(['a', 'b', 'c']);
		expect(filterPayments(rows, 'city', { from: '2026-12-02', to: '2026-12-02' })).toEqual([]);
	});

	test('the payments are grouped hospital by hospital with their own totals, newest first, and a hospital with none is left out', () => {
		const groups = paymentsByHospital(rows, sources, { from: '2026-12-01', to: '2026-12-31' });
		expect(groups.map((group) => group.id)).toEqual(['popular-clinic', 'city']);
		expect(groups[0]).toMatchObject({ name: 'Popular Clinic', count: 2, collected: 1500, charge: 300, net: 1200 });
		expect(groups[0]!.rows.map((item) => item.id)).toEqual(['b', 'a']);
		expect(groups[1]).toMatchObject({ name: 'City Hospital', count: 1, collected: 300, charge: 0, net: 300 });
	});

	test('a payment counts as one patient and its net amount in the income charts', () => {
		expect(paymentIncome(rows[0]!)).toEqual({ date: '2026-12-02', source: 'popular-clinic', consultations: 1, income: 800 });
	});
});

describe('GET /api/finance', () => {
	const answer = {
		currency: 'BDT',
		hasIncome: true,
		chamberId: 'all',
		chambers: [
			{ id: 'all', name: { en: 'All chambers', bn: 'সব চেম্বার' } },
			{ id: '8b17d0eb-6fe6-407e-bc51-ce1dbe102729', name: { bn: 'পপুলার ক্লিনিক', en: 'Popular Clinic' } },
			{ id: 'online', name: { en: 'Online video', bn: 'অনলাইন ভিডিও' } },
		],
		summary: { today: 0, week: 800, month: 800 },
		daily: [{ date: '2026-12-08', day: 8, amount: 800 }],
		weekly: [{ start: '2026-12-07', end: '2026-12-13', label: 'Dec 7', amount: 800 }],
		monthly: [{ start: '2026-12-01', end: '2026-12-13', label: 'Dec', amount: 800 }],
		incomeByChamber: {
			label: 'Dec 1 - Dec 13',
			items: [
				{ id: '8b17d0eb-6fe6-407e-bc51-ce1dbe102729', name: { en: 'Popular Clinic', bn: 'পপুলার ক্লিনিক' }, amount: 800 },
				{ id: 'online', name: { en: 'Online video', bn: 'অনলাইন ভিডিও' }, amount: 0 },
			],
		},
		period: 'month',
		periodStart: '2026-12-01',
		periodEnd: '2026-12-13',
		periodLabel: 'Dec 1 - Dec 13',
		chamberIncome: [
			{ id: '8b17d0eb-6fe6-407e-bc51-ce1dbe102729', name: { en: 'Popular Clinic', bn: 'পপুলার ক্লিনিক' }, consultations: 1, income: 800 },
			{ id: 'online', name: { en: '', bn: 'অনলাইন ভিডিও' }, consultations: 0, income: 0 },
			{ id: 'all', name: { en: 'All chambers', bn: 'সব চেম্বার' }, consultations: 1, income: 800 },
		],
		collections: { collected: 1000, hospital: 200, net: 800 },
	};

	test('cards, charts, the chamber table and the collection totals come from the answer', () => {
		const snapshot = financeSnapshot(answer);
		expect(snapshot).toMatchObject({
			hasIncome: true,
			chamberId: 'all',
			period: 'month',
			periodStart: '2026-12-01',
			periodEnd: '2026-12-13',
			periodLabel: 'Dec 1 - Dec 13',
			summary: { today: 0, week: 800, month: 800 },
			collections: { collected: 1000, hospital: 200, net: 800 },
			total: { consultations: 1, income: 800 },
		});
		expect(snapshot!.chambers.map((item) => item.id)).toEqual(['8b17d0eb-6fe6-407e-bc51-ce1dbe102729', 'online']);
		expect(snapshot!.chambers[0]!.name).toBe('Popular Clinic');
		expect(snapshot!.rows.map((row) => row.id)).toEqual(['8b17d0eb-6fe6-407e-bc51-ce1dbe102729', 'online']);
		expect(snapshot!.rows[1]!.name).toBe('অনলাইন ভিডিও');
		expect(snapshot!.daily).toEqual([{ key: '2026-12-08', label: '8', value: 800 }]);
		expect(snapshot!.weekly).toEqual([{ key: '2026-12-07', label: 'Dec 7', value: 800 }]);
		expect(snapshot!.monthly).toEqual([{ key: '2026-12-01', label: 'Dec', value: 800 }]);
		expect(snapshot!.byChamber[0]).toEqual({ key: '8b17d0eb-6fe6-407e-bc51-ce1dbe102729', label: 'Popular Clinic', value: 800 });
	});

	test('anything that is not the finance answer is left out', () => {
		expect(financeSnapshot(null)).toBeNull();
		expect(financeSnapshot({ message: 'Not found.' })).toBeNull();
	});

	test('a collection row uses the list fields, and there is no recorded-by name', () => {
		const page = collectionList({
			items: [{
				id: '5eabdc62-fd34-48c2-af1b-74548b80c4ee',
				date: '2026-12-08',
				dateText: '12/08/2026',
				chamberId: '8b17d0eb-6fe6-407e-bc51-ce1dbe102729',
				chamberName: { bn: 'পপুলার ক্লিনিক', en: 'Popular Clinic' },
				patientName: 'Talha123 Mitchell',
				patientPhone: '+8801712345670',
				amount: 1000,
				hospitalAmount: 200,
				netAmount: 800,
				currency: 'BDT',
				note: 'Visit fee',
				createdAt: '2026-12-09T09:03:38.072Z',
			}],
			page: 1,
			limit: 10,
			total: 1,
			collected: 1000,
			hospital: 200,
			net: 800,
		});
		expect(page).toMatchObject({ total: 1 });
		expect(page!.items[0]).toMatchObject({
			id: '5eabdc62-fd34-48c2-af1b-74548b80c4ee',
			date: '2026-12-08',
			source: '8b17d0eb-6fe6-407e-bc51-ce1dbe102729',
			hospital: 'Popular Clinic',
			patientName: 'Talha123 Mitchell',
			patientPhone: '+8801712345670',
			amount: 1000,
			charge: 200,
			net: 800,
			compounderName: '',
			note: 'Visit fee',
		});
		expect(collectionList({ patientName: 'Talha Mitchell' })).toBeNull();
	});

	test('a new collection is sent as the API body, with the day written MM/DD/YYYY', () => {
		expect(collectionBody({
			date: '2026-12-08',
			source: '8b17d0eb-6fe6-407e-bc51-ce1dbe102729',
			patientName: ' Talha123 Mitchell ',
			patientPhone: '01712345670',
			amount: '1000',
			note: ' Visit fee ',
		})).toEqual({
			date: '12/08/2026',
			chamberId: '8b17d0eb-6fe6-407e-bc51-ce1dbe102729',
			patientName: 'Talha123 Mitchell',
			patientPhone: '01712345670',
			amount: 1000,
			note: 'Visit fee',
		});
	});

	test('a short note stays whole, and a longer one stops after the first sentence', () => {
		expect(notePreview('Visit fee')).toEqual({ text: 'Visit fee', more: false });
		expect(notePreview('Paid in cash. Bring the file next week.')).toEqual({ text: 'Paid in cash...', more: true });
		const long = 'This note has no stop and it keeps going well past the space the table keeps for one line of a note';
		const preview = notePreview(long);
		expect(preview.more).toBe(true);
		expect(preview.text.endsWith('...')).toBe(true);
		expect(preview.text.length).toBeLessThan(long.length);
		expect(preview.text.includes('  ')).toBe(false);
	});

	test('all chambers is sent with no chamberId, because the backend rejects chamberId=all', () => {
		expect(financeParams({ period: 'today', chamberId: 'all' })).toEqual({ period: 'today' });
		expect(financeParams({ period: 'month' })).toEqual({ period: 'month' });
		expect(financeParams({ period: 'week', chamberId: 'online' })).toEqual({ period: 'week', chamberId: 'online' });
	});
});
