import type { APIRoute } from 'astro';
import { listFileName, patientListPdf, patientRecordPdf, recordFileName } from '../../../../lib/export/patients';
import { loadPatient, loadPatientExport, loadPatients, toPatient } from '../../../../lib/patients/server';
import { SITE_BRAND } from '../../../../lib/site/nav';
import { listRecords } from '../../../../lib/store/admin-api';
import type { Patient } from '../../../../lib/store/collections';
import { jsonError } from '../../../../lib/store/http';

export const prerender = false;

const pdf = (bytes: Uint8Array, fileName: string) =>
	new Response(bytes, {
		headers: {
			'Content-Type': 'application/pdf',
			'Content-Disposition': `attachment; filename="${fileName}"`,
			'Cache-Control': 'no-store',
		},
	});

/**
 * A PDF of the patient records. Without ?id it is the backend's list (Patient, Age / Gender, Condition, Phone,
 * Visits, Last visit). With ?id it is that one patient's record, built from the same fields.
 */
export const GET: APIRoute = async ({ url, request }) => {
	const now = new Date();
	const id = url.searchParams.get('id');
	const cookie = request.headers.get('cookie');

	if (id === null) {
		const remote = await loadPatientExport(cookie);
		if (remote) return pdf(remote, listFileName(now));
		const patients = (await loadPatients(cookie)) ?? ((await listRecords('patients')) as unknown as Patient[]);
		return pdf(patientListPdf(patients, SITE_BRAND, now), listFileName(now));
	}

	const remote = await loadPatient(cookie, id);
	const patient = remote ? toPatient(remote) : ((await listRecords('patients')) as unknown as Patient[]).find((entry) => entry.id === id);
	if (!patient) return jsonError(404, 'That patient no longer exists.');
	return pdf(patientRecordPdf(patient, SITE_BRAND, now), recordFileName(patient, now));
};
