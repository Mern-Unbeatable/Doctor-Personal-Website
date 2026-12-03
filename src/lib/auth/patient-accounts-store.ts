import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { dataDir } from '../store/paths';
import { replaceFile } from '../store/replace-file';
import { findAccount, newAccount, parsePatientAccounts, type PatientAccount } from './patient-accounts';

/** The patients who signed up, kept on the server in a file of their own (never part of the public content). */
const file = (): string => path.join(dataDir(), 'patient-accounts.json');

/** The saved list, or an empty one when nothing was saved yet or the file is damaged. Always read fresh. */
export async function readPatientAccounts(): Promise<PatientAccount[]> {
	try {
		return parsePatientAccounts(JSON.parse(await readFile(file(), 'utf8'))) ?? [];
	} catch {
		return [];
	}
}

async function writePatientAccounts(list: readonly PatientAccount[]): Promise<void> {
	await mkdir(path.dirname(file()), { recursive: true });
	const temp = `${file()}.${process.pid}.${Date.now()}.tmp`;
	await writeFile(temp, `${JSON.stringify(list, null, '\t')}\n`, 'utf8');
	await replaceFile(temp, file());
}

// One sign-up at a time, so two people (or one double click) can never save the same number twice.
let queue: Promise<unknown> = Promise.resolve();

/** Saves a new account. If the number is already there, nothing is saved and `created` is false. */
export function addPatientAccount(name: string, phone: string): Promise<{ created: boolean; account: PatientAccount }> {
	const task = async () => {
		const list = await readPatientAccounts();
		const existing = findAccount(list, phone);
		if (existing) return { created: false, account: existing };
		const account = newAccount(name, phone, Date.now());
		await writePatientAccounts([...list, account]);
		return { created: true, account };
	};
	const next = queue.then(task, task);
	queue = next.catch(() => undefined);
	return next;
}
