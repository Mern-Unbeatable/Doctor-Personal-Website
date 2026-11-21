import type { APIRoute } from 'astro';
import { listFileName, patientListPdf, patientRecordPdf, recordFileName } from '../../../../lib/export/patients';
import { SITE_BRAND } from '../../../../lib/site/nav';
import { listRecords } from '../../../../lib/store/admin-api';
import type { Patient } from '../../../../lib/store/collections';
import { jsonError } from '../../../../lib/store/http';

export const prerender = false;

/**
 * A PDF of the patient records, as a download. Without ?id it holds the whole list; with ?id it holds that one
 * patient. The sign-in and the compounder's right to see patients are checked by the middleware, like every
 * other /api/admin request.
 */
export const GET: APIRoute = async ({ url }) => {
	const patients = (await listRecords('patients')) as unknown as Patient[];
	const now = new Date();
	const id = url.searchParams.get('id');

	let bytes: Uint8Array<ArrayBuffer>;
	let fileName: string;
	if (id === null) {
		bytes = patientListPdf(patients, SITE_BRAND, now);
		fileName = listFileName(now);
	} else {
		const patient = patients.find((entry) => entry.id === id);
		if (!patient) return jsonError(404, 'That patient no longer exists.');
		bytes = patientRecordPdf(patient, SITE_BRAND, now);
		fileName = recordFileName(patient, now);
	}

	return new Response(bytes, {
		headers: {
			'Content-Type': 'application/pdf',
			'Content-Disposition': `attachment; filename="${fileName}"`,
			'Cache-Control': 'no-store',
		},
	});
};
