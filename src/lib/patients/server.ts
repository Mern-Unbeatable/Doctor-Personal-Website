import type { PatientRecord } from '../api/backend';
import { PATHS, withQuery } from '../api/paths';
import { backendEnabled, callBackend, callBackendFile } from '../auth/backend-server';
import { readCookie } from '../state/cookie-storage';
import { formGender, formVisit } from './convert';
import type { Patient } from '../store/collections';

const PAGE = 50;

/** The doctor's token from the sign-in cookie, or an empty string. */
export function doctorToken(cookie: string | null): string {
	const raw = readCookie(cookie ?? '', 'doctor-backend-session');
	if (!raw) return '';
	try {
		const stored = JSON.parse(raw) as { state?: { token?: unknown } };
		return typeof stored.state?.token === 'string' ? stored.state.token : '';
	} catch {
		return '';
	}
}

function asItems(data: Record<string, unknown>): PatientRecord[] {
	return Array.isArray(data.items) ? (data.items as PatientRecord[]) : [];
}

/** The patients on the backend, or null when this server cannot ask for them. */
export async function loadPatientRecords(cookie: string | null): Promise<PatientRecord[] | null> {
	if (!backendEnabled()) return null;
	const token = doctorToken(cookie);
	if (!token) return null;
	const first = await callBackend(withQuery(PATHS.backend.patients, { page: 1, limit: PAGE }), { token });
	if (first.status !== 200) return null;
	const items = asItems(first.data);
	const total = typeof first.data.total === 'number' ? first.data.total : items.length;
	for (let page = 2; page <= 10 && items.length < total; page += 1) {
		const next = await callBackend(withQuery(PATHS.backend.patients, { page, limit: PAGE }), { token });
		if (next.status !== 200) break;
		const more = asItems(next.data);
		items.push(...more);
		if (more.length === 0) break;
	}
	return items;
}

/** The record the rest of the dashboard already reads. An empty age is 0, which those screens already treat as blank. */
export function toPatient(record: PatientRecord): Patient {
	return {
		id: record.id,
		name: record.fullName ?? '',
		age: typeof record.age === 'number' ? record.age : 0,
		gender: formGender(record.gender),
		phone: record.phone ?? '',
		email: record.email ?? '',
		condition: record.mainCondition ?? '',
		visitType: formVisit(record.consultationType),
		notes: record.notes ?? '',
		visits: typeof record.visitCount === 'number' ? record.visitCount : 0,
		lastVisit: record.lastVisit ?? '',
	};
}

export async function loadPatients(cookie: string | null): Promise<Patient[] | null> {
	const records = await loadPatientRecords(cookie);
	return records ? records.map(toPatient) : null;
}

export async function loadPatient(cookie: string | null, id: string): Promise<PatientRecord | null> {
	if (!backendEnabled()) return null;
	const token = doctorToken(cookie);
	if (!token) return null;
	const answer = await callBackend(PATHS.backend.patient(id), { token });
	if (answer.status !== 200 || typeof answer.data.id !== 'string') return null;
	return answer.data as unknown as PatientRecord;
}

/** The list PDF the backend makes. Null when the file did not come back. */
export async function loadPatientExport(cookie: string | null): Promise<Uint8Array | null> {
	if (!backendEnabled()) return null;
	const token = doctorToken(cookie);
	if (!token) return null;
	const file = await callBackendFile(PATHS.backend.patientExport, token);
	if (file.status !== 200 || !file.bytes) return null;
	const pdf = file.type.includes('pdf') || (file.bytes[0] === 0x25 && file.bytes[1] === 0x50 && file.bytes[2] === 0x44 && file.bytes[3] === 0x46);
	return pdf ? file.bytes : null;
}
