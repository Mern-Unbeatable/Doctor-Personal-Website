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

const COLLECTION_PAGE = 50;

/** One page of GET /api/collections, or null when this is not that answer. The list has no "recorded by" name. */
export function collectionList(data: unknown): { items: PaymentRecord[]; total: number } | null {
	const body = asRecord(data);
	if (!body || !Array.isArray(body.items)) return null;
	const items = asList(body.items).flatMap((item): PaymentRecord[] => {
		const id = typeof item.id === 'string' ? item.id : '';
		const date = typeof item.date === 'string' ? item.date : '';
		if (!id || !date) return [];
		const created = typeof item.createdAt === 'string' ? Date.parse(item.createdAt) : 0;
		return [{
			id,
			date,
			source: typeof item.chamberId === 'string' ? item.chamberId : '',
			hospital: englishName(item.chamberName),
			patientName: typeof item.patientName === 'string' ? item.patientName : '',
			patientPhone: typeof item.patientPhone === 'string' ? item.patientPhone : '',
			amount: moneyOf(item.amount),
			charge: moneyOf(item.hospitalAmount),
			net: moneyOf(item.netAmount),
			compounderName: '',
			note: typeof item.note === 'string' ? item.note : '',
			createdAt: Number.isNaN(created) ? 0 : created,
		}];
	});
	return { items, total: typeof body.total === 'number' ? body.total : items.length };
}

/** How many rows to ask for on each page of the collection list. */
export const COLLECTION_LIMIT = COLLECTION_PAGE;

/** The body POST /api/collections asks for. The form keeps the day as YYYY-MM-DD; this API asks for MM/DD/YYYY. */
export function collectionBody(values: { date?: unknown; source?: unknown; patientName?: unknown; patientPhone?: unknown; amount?: unknown; note?: unknown }): {
	date: string;
	chamberId: string;
	patientName: string;
	patientPhone: string;
	amount: number;
	note: string;
} {
	const raw = typeof values.date === 'string' ? values.date.trim() : '';
	const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
	const amount = typeof values.amount === 'number' ? values.amount : Number(values.amount);
	return {
		date: iso ? `${iso[2]}/${iso[3]}/${iso[1]}` : raw,
		chamberId: typeof values.source === 'string' ? values.source : '',
		patientName: typeof values.patientName === 'string' ? values.patientName.trim() : '',
		patientPhone: typeof values.patientPhone === 'string' ? values.patientPhone.trim() : '',
		amount: Number.isFinite(amount) ? amount : 0,
		note: typeof values.note === 'string' ? values.note.trim() : '',
	};
}

/** The table shows about one sentence. Anything longer is offered in full. */
const NOTE_CAP = 72;

function clipAtWord(text: string, max: number): string {
	if (text.length <= max) return text.trimEnd();
	const slice = text.slice(0, max);
	const space = slice.lastIndexOf(' ');
	return (space > 24 ? slice.slice(0, space) : slice).trimEnd();
}

/** The note as the table shows it. `more` means the rest is behind Read. */
export function notePreview(note: string): { text: string; more: boolean } {
	const clean = note.replace(/\s+/g, ' ').trim();
	if (!clean) return { text: '', more: false };
	const mark = clean.search(/[.!?।](?=\s|$)/);
	const sentence = mark === -1 ? '' : clean.slice(0, mark + 1).trim();
	const after = mark === -1 ? '' : clean.slice(mark + 1).trim();
	if (!after && (sentence || clean).length <= NOTE_CAP) return { text: clean, more: false };
	const source = sentence && sentence.length <= NOTE_CAP ? sentence : clean;
	const clipped = clipAtWord(source, NOTE_CAP).replace(/[.!?।]+$/, '').trimEnd();
	return { text: `${clipped}...`, more: true };
}

/** A payment as an income record: what the doctor keeps (the net amount) for one patient. The charts and cards add these up with the income book. */
export const paymentIncome = (row: Pick<PaymentRecord, 'date' | 'source' | 'net'>): IncomeRecord => ({ date: row.date, source: row.source, consultations: 1, income: row.net });

// ---------------------------------------------------------------------------
// GET /api/finance: the page shows these figures instead of adding up the local books
// ---------------------------------------------------------------------------

/** Filters the finance page sends. `chamberId` is `"all"` on the page, or one chamber (or `"online"`). */
export interface FinanceQuery {
	period?: Period;
	chamberId?: string;
}

/**
 * Query for GET /api/finance. "All chambers" is the call with no chamberId: the backend rejects chamberId=all.
 * A real chamber id, including "online", is sent.
 */
export function financeParams(query: FinanceQuery): { period?: Period; chamberId?: string } {
	return {
		...(query.period ? { period: query.period } : {}),
		...(query.chamberId && query.chamberId !== 'all' ? { chamberId: query.chamberId } : {}),
	};
}

/** One bar, already labelled by the API. */
export interface FinanceBar {
	key: string;
	label: string;
	value: number;
}

/** One chamber row in the table. The "all" row is the footer, not a body row. */
export interface FinanceChamberRow {
	id: string;
	name: string;
	consultations: number;
	income: number;
}

/** What the Finance page draws when GET /api/finance answered. */
export interface FinanceSnapshot {
	hasIncome: boolean;
	chamberId: string;
	period: Period;
	periodLabel: string;
	/** First and last day of the chosen period ("YYYY-MM-DD"). The collection list is filtered to these. */
	periodStart: string;
	periodEnd: string;
	/** Chambers for the filter. "All chambers" is not in this list; the page already has that choice. */
	chambers: IncomeSource[];
	summary: { today: number; week: number; month: number };
	daily: FinanceBar[];
	weekly: FinanceBar[];
	monthly: FinanceBar[];
	/** Income by chamber for the chosen period. */
	byChamber: FinanceBar[];
	rows: FinanceChamberRow[];
	total: Totals;
	collections: { collected: number; hospital: number; net: number };
}

const PERIODS: readonly Period[] = ['today', 'week', 'month'];

const asRecord = (value: unknown): Record<string, unknown> | null =>
	value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

const asList = (value: unknown): Record<string, unknown>[] =>
	Array.isArray(value) ? value.flatMap((item) => { const record = asRecord(item); return record ? [record] : []; }) : [];

const moneyOf = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);

/** The English name. A plain string is kept. Bangla is used only when English is empty. */
export function englishName(name: unknown): string {
	if (typeof name === 'string') return name.trim();
	const record = asRecord(name);
	if (!record) return '';
	const en = typeof record.en === 'string' ? record.en.trim() : '';
	const bn = typeof record.bn === 'string' ? record.bn.trim() : '';
	return en || bn;
}

/** The finance answer as the page shows it, or null when this is not that answer. */
export function financeSnapshot(data: unknown): FinanceSnapshot | null {
	const body = asRecord(data);
	const summary = asRecord(body?.summary);
	if (!body || !summary) return null;
	const cards = { today: moneyOf(summary.today), week: moneyOf(summary.week), month: moneyOf(summary.month) };
	const chambers = asList(body.chambers)
		.map((item) => ({ id: typeof item.id === 'string' ? item.id : '', name: englishName(item.name) }))
		.filter((item) => item.id !== '' && item.id !== 'all');
	const chamberIncome = asList(body.chamberIncome)
		.map((item) => ({
			id: typeof item.id === 'string' ? item.id : '',
			name: englishName(item.name),
			consultations: moneyOf(item.consultations),
			income: moneyOf(item.income),
		}))
		.filter((item) => item.id !== '');
	const all = chamberIncome.find((item) => item.id === 'all');
	const rows = chamberIncome.filter((item) => item.id !== 'all');
	const chartItems = asList(asRecord(body.incomeByChamber)?.items);
	const byChamber: FinanceBar[] = chartItems.length > 0
		? chartItems.flatMap((item) => {
			const key = typeof item.id === 'string' ? item.id : '';
			if (key === '' || key === 'all') return [];
			return [{ key, label: englishName(item.name), value: moneyOf(item.amount) }];
		})
		: rows.map((row) => ({ key: row.id, label: row.name, value: row.income }));
	const daily = asList(body.daily).flatMap((item) => {
		const date = typeof item.date === 'string' ? item.date : '';
		if (!date) return [];
		const day = typeof item.day === 'number' ? String(item.day) : String(Number(date.slice(8)));
		return [{ key: date, label: day, value: moneyOf(item.amount) }];
	});
	const weekly = asList(body.weekly).flatMap((item) => {
		const start = typeof item.start === 'string' ? item.start : '';
		if (!start) return [];
		return [{ key: start, label: typeof item.label === 'string' ? item.label : start, value: moneyOf(item.amount) }];
	});
	const monthly = asList(body.monthly).flatMap((item) => {
		const start = typeof item.start === 'string' ? item.start : '';
		if (!start) return [];
		return [{ key: start, label: typeof item.label === 'string' ? item.label : start, value: moneyOf(item.amount) }];
	});
	const collections = asRecord(body.collections);
	const incomeByChamber = asRecord(body.incomeByChamber);
	const periodLabel = typeof body.periodLabel === 'string' && body.periodLabel
		? body.periodLabel
		: typeof incomeByChamber?.label === 'string' ? incomeByChamber.label : '';
	const period = typeof body.period === 'string' && (PERIODS as readonly string[]).includes(body.period) ? (body.period as Period) : 'month';
	return {
		hasIncome: typeof body.hasIncome === 'boolean' ? body.hasIncome : cards.today + cards.week + cards.month > 0,
		chamberId: typeof body.chamberId === 'string' && body.chamberId ? body.chamberId : 'all',
		period,
		periodLabel,
		periodStart: typeof body.periodStart === 'string' ? body.periodStart : '',
		periodEnd: typeof body.periodEnd === 'string' ? body.periodEnd : '',
		chambers,
		summary: cards,
		daily,
		weekly,
		monthly,
		byChamber,
		rows,
		total: all
			? { consultations: all.consultations, income: all.income }
			: rows.reduce((sum, row) => ({ consultations: sum.consultations + row.consultations, income: sum.income + row.income }), { consultations: 0, income: 0 }),
		collections: {
			collected: moneyOf(collections?.collected),
			hospital: moneyOf(collections?.hospital),
			net: moneyOf(collections?.net),
		},
	};
}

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
