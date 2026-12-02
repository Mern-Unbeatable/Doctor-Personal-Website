import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { FIXED_NUMBERS, orFixed } from '../auth/fixed-numbers';
import { dataDir } from '../store/paths';
import { replaceFile } from '../store/replace-file';
import { cleanPermissions } from './permissions';
import { DEFAULT_PERMISSIONS, PERMISSIONS_VERSION, parseCompounders, type Compounder } from './store';

/**
 * The compounders, kept on the server so what the doctor ticks on the Compounders page decides what a compounder may
 * do in the real dashboard. A file of its own, never part of the public content. Until the doctor saves a change, the
 * list is the compounder set in the server settings (COMPOUNDER_PHONE and COMPOUNDER_EMAIL), with every area open.
 */

const FILE_NAME = 'compounders.json';
const SEED_ID = 'cmp-main';
const SEED_NAME = 'Compounder';

export interface CompounderSeedEnv {
	COMPOUNDER_PHONE?: string;
	COMPOUNDER_EMAIL?: string;
}

/** The first list: the one compounder from the server settings, or the fixed compounder when none is set. It starts with the default areas. */
export function seedCompounders(env: CompounderSeedEnv): Compounder[] {
	const phone = orFixed(env.COMPOUNDER_PHONE, FIXED_NUMBERS.compounder);
	return [{ id: SEED_ID, name: SEED_NAME, phone, email: orFixed(env.COMPOUNDER_EMAIL, FIXED_NUMBERS.compounderEmail), active: true, permissions: cleanPermissions(DEFAULT_PERMISSIONS), createdAt: 0, permissionsVersion: PERMISSIONS_VERSION }];
}

const file = (): string => path.join(dataDir(), FILE_NAME);

const seedEnv = (): CompounderSeedEnv => ({
	COMPOUNDER_PHONE: process.env.COMPOUNDER_PHONE ?? import.meta.env.COMPOUNDER_PHONE,
	COMPOUNDER_EMAIL: process.env.COMPOUNDER_EMAIL ?? import.meta.env.COMPOUNDER_EMAIL,
});

/** The saved list, or the first list when nothing was saved (or the saved file is damaged). Always read fresh. */
export async function readCompounders(): Promise<Compounder[]> {
	try {
		return parseCompounders(JSON.parse(await readFile(file(), 'utf8'))) ?? seedCompounders(seedEnv());
	} catch {
		return seedCompounders(seedEnv());
	}
}

export async function writeCompounders(list: readonly Compounder[]): Promise<void> {
	await mkdir(path.dirname(file()), { recursive: true });
	const temp = `${file()}.${process.pid}.${Date.now()}.tmp`;
	await writeFile(temp, `${JSON.stringify(list, null, '\t')}\n`, 'utf8');
	await replaceFile(temp, file());
}
