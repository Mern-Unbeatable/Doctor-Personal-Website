import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { FULL_ACCESS_PERMISSIONS } from '../src/lib/staff/store';

/**
 * Most tests sign in as the compounder to check the pages it can use, so before the run the doctor has "ticked
 * everything" for it: this saved list gives the test compounder every area. The compounder tests
 * (dashboard-crud-compounders) start again from the default. A list that was already saved (for example from using the
 * dashboard by hand) is kept aside during the run and put back afterwards, so an old list never changes the tests.
 */
const dataDir = process.env.CONTENT_DATA_DIR || path.join(process.cwd(), 'data');
const file = path.join(dataDir, 'compounders.json');
// The sign-up tests add patients: their accounts and the doctor's Patients list are put back as they were after the run.
const keptFiles = ['patient-accounts.json', 'patients.json'].map((name) => path.join(dataDir, name));

export default function globalSetup(): () => void {
	const before = existsSync(file) ? readFileSync(file, 'utf8') : null;
	const kept = keptFiles.map((name) => (existsSync(name) ? readFileSync(name, 'utf8') : null));
	mkdirSync(dataDir, { recursive: true });
	const compounder = {
		id: 'cmp-main',
		name: 'Compounder',
		phone: process.env.COMPOUNDER_PHONE?.trim() || '+8801771771916',
		email: process.env.COMPOUNDER_EMAIL?.trim() || 'compounder@gmail.com',
		active: true,
		permissions: FULL_ACCESS_PERMISSIONS,
		createdAt: 0,
	};
	writeFileSync(file, `${JSON.stringify([compounder], null, '\t')}\n`, 'utf8');
	return () => {
		keptFiles.forEach((name, index) => {
			const text = kept[index];
			if (text === null || text === undefined) rmSync(name, { force: true });
			else writeFileSync(name, text, 'utf8');
		});
		if (before === null) rmSync(file, { force: true });
		else writeFileSync(file, before, 'utf8');
	};
}
