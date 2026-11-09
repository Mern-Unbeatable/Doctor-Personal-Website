import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { COLLECTIONS, SEEDS, loadCollection, type Appointment, type Patient } from './collections';
import { seedAppointments, seedPatients } from './private-seeds';

/** Server-only file access for the dashboard. Never import this from client code. */

export const dataDir = (): string => process.env.CONTENT_DATA_DIR ?? path.join(process.cwd(), 'data');

/**
 * Editing writes files on the computer running the site. A host with a read-only disk
 * (such as Vercel) cannot do that, so editing is switched off there.
 */
export function editingEnabled(): boolean {
	return !process.env.VERCEL && process.env.CONTENT_EDITING !== 'off';
}

function seedFor(name: string): unknown {
	// Demo records only make sense where the doctor can edit or delete them (their own computer).
	if (name === 'appointments') return editingEnabled() ? seedAppointments(new Date()) : [];
	if (name === 'patients') return editingEnabled() ? seedPatients(new Date()) : [];
	// Website content: when no file is on disk (a read-only host), use what was built into the site.
	if (name in SEEDS) return loadCollection(name, SEEDS[name]);
	throw new Error(`Unknown collection: ${name}`);
}

function fileFor(name: string): string {
	const info = COLLECTIONS.find((collection) => collection.name === name);
	if (!info) throw new Error(`Unknown collection: ${name}`);
	return path.join(dataDir(), info.file);
}

/** Reads the saved file, or the built-in content when nothing has been saved yet. Always fresh from disk. */
export async function readFresh<T>(name: string): Promise<T> {
	try {
		return JSON.parse(await readFile(fileFor(name), 'utf8')) as T;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'ENOENT') return structuredClone(seedFor(name)) as T;
		throw error;
	}
}

export async function writeCollection(name: string, data: unknown): Promise<void> {
	const file = fileFor(name);
	await mkdir(path.dirname(file), { recursive: true });
	const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
	await writeFile(temp, `${JSON.stringify(data, null, '\t')}\n`, 'utf8');
	await rename(temp, file);
}

// One write at a time per collection, so two quick saves can never overwrite each other.
const queues = new Map<string, Promise<unknown>>();

export function withCollection<R>(name: string, task: () => Promise<R>): Promise<R> {
	const previous = queues.get(name) ?? Promise.resolve();
	const next = previous.then(task, task);
	queues.set(
		name,
		next.catch(() => undefined),
	);
	return next;
}

export const readAppointments = () => readFresh<Appointment[]>('appointments');
export const readPatients = () => readFresh<Patient[]>('patients');
