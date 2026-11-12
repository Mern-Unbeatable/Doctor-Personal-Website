import type { WeeklySchedule } from '../chambers/content';

/**
 * Income figures for the finance dashboard. SAMPLE DATA: the records are generated, one per day a source is open, so
 * the dashboard can be shown before there is a real record of payments. A real source only has to return the same
 * IncomeRecord list; nothing else here changes.
 */

/** How many days back the sample data goes: enough for six months of charts. */
export const GENERATION_DAYS = 180;
const DAILY_DAYS = 14;
const WEEKLY_WEEKS = 8;
const MONTHLY_MONTHS = 6;
const DAYS_PER_WEEK = 7;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
/** Sample visits per open day: at least MIN, at most MIN plus the spread minus one. */
const MIN_DAILY_CONSULTATIONS = 2;
const DAILY_CONSULTATION_SPREAD = 7;
const HASH_SEED = 5381;
const HASH_MULTIPLIER = 33;

export interface IncomeSource {
	id: string;
	name: string;
	/** Fee for one consultation, as a number. */
	fee: number;
	schedule: WeeklySchedule;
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
const weekdayOf = (iso: string): number => new Date(`${iso}T00:00:00Z`).getUTCDay();
const daysAgo = (day: Date, count: number): string => isoOf(utcOf(day) - count * MS_PER_DAY);

/** A small stable number from text, so the same day always gives the same sample figures. */
function hashOf(text: string): number {
	let hash = HASH_SEED;
	for (const character of text) hash = (hash * HASH_MULTIPLIER + character.charCodeAt(0)) >>> 0;
	return hash;
}

export function buildSampleIncome(today: Date, sources: readonly IncomeSource[], days = GENERATION_DAYS): IncomeRecord[] {
	const records: IncomeRecord[] = [];
	for (let back = days - 1; back >= 0; back -= 1) {
		const date = daysAgo(today, back);
		for (const source of sources) {
			if (!source.schedule.days.includes(weekdayOf(date))) continue;
			const consultations = MIN_DAILY_CONSULTATIONS + (hashOf(`${date}:${source.id}`) % DAILY_CONSULTATION_SPREAD);
			records.push({ date, source: source.id, consultations, income: consultations * source.fee });
		}
	}
	return records;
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
