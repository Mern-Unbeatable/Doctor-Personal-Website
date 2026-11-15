/**
 * Keeps the uploaded files themselves (the sample data keeps only their details). MOCK: they live in this browser's
 * IndexedDB, which holds many megabytes, so a big PDF can still be opened later and by the doctor dashboard, which
 * uses the same browser. Nothing is sent to a server.
 */
const DATABASE = 'mock-portal-files';
const STORE = 'files';
const VERSION = 1;

function open(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const request = indexedDB.open(DATABASE, VERSION);
		request.onupgradeneeded = () => request.result.createObjectStore(STORE);
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
	const database = await open();
	try {
		return await new Promise<T>((resolve, reject) => {
			const request = work(database.transaction(STORE, mode).objectStore(STORE));
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error);
		});
	} finally {
		database.close();
	}
}

/** Returns false when the browser would not keep it (the file then opens only until the page is closed). */
export async function putFile(id: string, file: Blob): Promise<boolean> {
	try {
		await run('readwrite', (store) => store.put(file, id));
		return true;
	} catch {
		return false;
	}
}

export async function getFile(id: string): Promise<Blob | null> {
	try {
		return (await run<Blob | undefined>('readonly', (store) => store.get(id))) ?? null;
	} catch {
		return null;
	}
}

export async function deleteFile(id: string): Promise<void> {
	try {
		await run('readwrite', (store) => store.delete(id));
	} catch {
		/* nothing to delete */
	}
}
