import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { dataDir } from '../store/paths';
import { chargeProblems, isChargeType, type ChargeType } from '../finance/charge';

/**
 * A copy of a chamber's hospital charge for a list that leaves the charge off. The saved value is also sent on
 * PATCH /api/chambers/:id as hospitalCharge "FIXED" or "PERCENT" (0 to 100) with hospitalChargeAmount.
 */
export interface ChamberCharge {
	chargeType: ChargeType;
	/** The amount (fixed) or the percentage, as text. */
	hospitalCharge: string;
}

export type ChargeBook = Record<string, ChamberCharge>;

const file = () => path.join(dataDir(), 'chamber-charges.json');

export async function readCharges(): Promise<ChargeBook> {
	try {
		const parsed = JSON.parse(await readFile(file(), 'utf8')) as unknown;
		if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
		const book: ChargeBook = {};
		for (const [id, value] of Object.entries(parsed as Record<string, { chargeType?: unknown; hospitalCharge?: unknown }>)) {
			if (isChargeType(value?.chargeType)) book[id] = { chargeType: value.chargeType, hospitalCharge: typeof value.hospitalCharge === 'string' ? value.hospitalCharge : '' };
		}
		return book;
	} catch {
		return {};
	}
}

/** Saves run one after another, so two quick saves never lose each other. */
let queue: Promise<unknown> = Promise.resolve();

async function change(update: (book: ChargeBook) => ChargeBook): Promise<void> {
	const run = queue.then(async () => {
		const next = update(await readCharges());
		await mkdir(dataDir(), { recursive: true });
		const temporary = `${file()}.tmp`;
		await writeFile(temporary, `${JSON.stringify(next, null, '\t')}\n`, 'utf8');
		await rename(temporary, file());
	});
	queue = run.catch(() => undefined);
	return run;
}

/** Validates and saves one chamber's charge. Returns the problems, or none. */
export async function saveCharge(id: string, input: { chargeType?: unknown; hospitalCharge?: unknown }): Promise<Record<string, string>> {
	if (!isChargeType(input.chargeType)) return { chargeType: 'Choose what the hospital takes.' };
	const problems = chargeProblems(input.chargeType, input.hospitalCharge);
	if (Object.keys(problems).length > 0) return problems;
	const chargeType = input.chargeType as ChargeType;
	await change((book) => ({ ...book, [id]: { chargeType, hospitalCharge: chargeType === 'none' ? '' : String(input.hospitalCharge ?? '').trim() } }));
	return {};
}

export const removeCharge = (id: string): Promise<void> =>
	change((book) => {
		const { [id]: _gone, ...rest } = book;
		return rest;
	});
