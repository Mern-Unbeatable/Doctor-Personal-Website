import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { FULL_ACCESS_PERMISSIONS } from '../src/lib/staff/store';

/**
 * A real compounder starts with every area closed until the doctor ticks it. Most tests sign in as the compounder to
 * check the pages it can use, so before the run the doctor has "ticked everything" for it: this saved list gives the
 * test compounder every area. The compounder tests (dashboard-crud-compounders) start again from the closed default.
 * The file is removed after the run, unless it was already there.
 */
const dataDir = process.env.CONTENT_DATA_DIR || path.join(process.cwd(), 'data');
const file = path.join(dataDir, 'compounders.json');

export default function globalSetup(): () => void {
	if (existsSync(file)) return () => {};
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
	return () => rmSync(file, { force: true });
}
