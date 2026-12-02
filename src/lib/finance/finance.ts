/**
 * Income figures for the finance dashboard. The doctor writes the income book (one entry for the patients a chamber, or
 * the online clinic, saw on one day) and every figure on the Finance page is added up from those entries.
 */

const DAILY_DAYS = 14;
const WEEKLY_WEEKS = 8;
const MONTHLY_MONTHS = 6;
const DAYS_PER_WEEK = 7;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** The id of the online video clinic among the places income is kept for. */
export const ONLINE_SOURCE_ID = 'online';
export const ONLINE_SOURCE_NAME = 'Online video';

/** A place income is kept for: a chamber or the online clinic. */
export interface IncomeSource {
	id: string;
	name: string;
}

export interface IncomeRecord {
	/** "YYYY-MM-DD" */
	date: string;
	source: string;
	consultations: number;
	income: number;
}

export type SourceFilter = 'all' | string;
export type Period = 'today' | 'week' | 'month';
export interface DateRange {
	from: string;
	to: string;
}
export interface Point {
	/** The day, week start ("YYYY-MM-DD") or month ("YYYY-MM") the value is for. */
	key: string;
	value: number;
}
export interface Totals {
	consultations: number;
	income: number;
}
export interface SourceRow extends Totals {
	id: string;
	name: string;
}

/** The number in a price such as "$1,250". Anything that is not a number gives 0. */
export function parseAmount(price: string): number {
	const amount = Number(price.replace(/[^\d.]/g, ''));
	return Number.isFinite(amount) ? amount : 0;
}

const utcOf = (day: Date): number => Date.UTC(day.getFullYear(), day.getMonth(), day.getDate());
const isoOf = (utcMs: number): string => new Date(utcMs).toISOString().slice(0, 10);
const daysAgo = (day: Date, count: number): string => isoOf(utcOf(day) - count * MS_PER_DAY);

/**
 * Every place to show: the chambers and the online clinic as they are now, then any place that has income entries but
 * is no longer a chamber (it was removed), named as it was when the entry was saved, so its money is never left out.
 */
export function sourcesFor(
	chambers: readonly IncomeSource[],
	onlineName: string,
	entries: readonly { source: string; sourceName?: string }[],
): IncomeSource[] {
	const sources: IncomeSource[] = [...chambers.map(({ id, name }) => ({ id, name })), { id: ONLINE_SOURCE_ID, name: onlineName }];
	for (const entry of entries) {
		if (sources.some((source) => source.id === entry.source)) continue;
		sources.push({ id: entry.source, name: entry.sourceName || entry.source });
	}
	return sources;
}

export const filterRecords = (records: readonly IncomeRecord[], source: SourceFilter): IncomeRecord[] =>
	source === 'all' ? [...records] : records.filter((record) => record.source === source);

export const totalOf = (records: readonly IncomeRecord[]): Totals =>
	records.reduce((sum, record) => ({ consultations: sum.consultations + record.consultations, income: sum.income + record.income }), { consultations: 0, income: 0 });

const incomeBetween = (records: readonly IncomeRecord[], range: DateRange): number =>
	totalOf(records.filter((record) => record.date >= range.from && record.date <= range.to)).income;

export function periodRange(period: Period, today: Date): DateRange {
	const to = isoOf(utcOf(today));
	if (period === 'today') return { from: to, to };
	if (period === 'week') return { from: daysAgo(today, DAYS_PER_WEEK - 1), to };
	return { from: `${to.slice(0, 7)}-01`, to };
}

export function summarize(records: readonly IncomeRecord[], today: Date): { today: number; week: number; month: number } {
	return {
		today: incomeBetween(records, periodRange('today', today)),
		week: incomeBetween(records, periodRange('week', today)),
		month: incomeBetween(records, periodRange('month', today)),
	};
}

export function dailySeries(records: readonly IncomeRecord[], today: Date, days = DAILY_DAYS): Point[] {
	return Array.from({ length: days }, (_, index) => {
		const key = daysAgo(today, days - 1 - index);
		return { key, value: incomeBetween(records, { from: key, to: key }) };
	});
}

/** Buckets of seven days; the last one ends today. The key is the first day of the bucket. */
export function weeklySeries(records: readonly IncomeRecord[], today: Date, weeks = WEEKLY_WEEKS): Point[] {
	return Array.from({ length: weeks }, (_, index) => {
		const end = daysAgo(today, (weeks - 1 - index) * DAYS_PER_WEEK);
		const start = isoOf(Date.parse(`${end}T00:00:00Z`) - (DAYS_PER_WEEK - 1) * MS_PER_DAY);
		return { key: start, value: incomeBetween(records, { from: start, to: end }) };
	});
}

/** Calendar months; the last one is the month so far. */
export function monthlySeries(records: readonly IncomeRecord[], today: Date, months = MONTHLY_MONTHS): Point[] {
	return Array.from({ length: months }, (_, index) => {
		const month = new Date(Date.UTC(today.getFullYear(), today.getMonth() - (months - 1 - index), 1));
		const key = month.toISOString().slice(0, 7);
		return { key, value: totalOf(records.filter((record) => record.date.startsWith(key))).income };
	});
}

/** One row for every source, in the given order, with zeros for a source that had nothing in the period. */
export function bySource(records: readonly IncomeRecord[], sources: readonly Pick<IncomeSource, 'id' | 'name'>[], range: DateRange): SourceRow[] {
	return sources.map((source) => {
		const inRange = records.filter((record) => record.source === source.id && record.date >= range.from && record.date <= range.to);
		return { id: source.id, name: source.name, ...totalOf(inRange) };
	});
}

// ---------------------------------------------------------------------------
// Patient collections: the payments compounders record, with the hospital charge taken off
// ---------------------------------------------------------------------------

/** One payment as the Finance page shows it. */
export interface PaymentRecord {
	id: string;
	/** "YYYY-MM-DD" */
	date: string;
	/** The chamber (hospital) id. */
	source: string;
	hospital: string;
	patientName: string;
	patientPhone: string;
	amount: number;
	charge: number;
	net: number;
	compounderName: string;
	note: string;
	createdAt: number;
}

export interface PaymentTotals {
	/** Payments (one for each patient visit). */
	count: number;
	collected: number;
	charge: number;
	net: number;
}

export interface HospitalGroup extends PaymentTotals {
	id: string;
	name: string;
	/** Newest first. */
	rows: PaymentRecord[];
}

const CENTS = 100;
const roundCents = (value: number): number => Math.round(value * CENTS) / CENTS;

export const NO_PAYMENTS: PaymentTotals = { count: 0, collected: 0, charge: 0, net: 0 };

export const paymentTotals = (rows: readonly PaymentRecord[]): PaymentTotals => ({
	count: rows.length,
	collected: roundCents(rows.reduce((sum, row) => sum + row.amount, 0)),
	charge: roundCents(rows.reduce((sum, row) => sum + row.charge, 0)),
	net: roundCents(rows.reduce((sum, row) => sum + row.net, 0)),
});

/** The payments of one hospital (or all of them) in a period (or all time). */
export const filterPayments = (rows: readonly PaymentRecord[], source: SourceFilter, range?: DateRange): PaymentRecord[] =>
	rows.filter((row) => (source === 'all' || row.source === source) && (!range || (row.date >= range.from && row.date <= range.to)));

/** A payment as an income record: what the doctor keeps (the net amount) for one patient. The charts and cards add these up with the income book. */
export const paymentIncome = (row: Pick<PaymentRecord, 'date' | 'source' | 'net'>): IncomeRecord => ({ date: row.date, source: row.source, consultations: 1, income: row.net });

/**
 * The payments of a period, grouped hospital by hospital in the order of the places given. A hospital with no payment
 * in the period is left out. Inside a hospital the newest payment is first.
 */
export function paymentsByHospital(rows: readonly PaymentRecord[], sources: readonly Pick<IncomeSource, 'id' | 'name'>[], range: DateRange): HospitalGroup[] {
	return sources
		.map((source) => {
			const own = filterPayments(rows, source.id, range).sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
			// The hospital is named as its newest payment names it (its hospital name, or the chamber name when it has none).
			return { id: source.id, name: own[0]?.hospital || source.name, rows: own, ...paymentTotals(own) };
		})
		.filter((group) => group.rows.length > 0);
}
