import { validateAppointment, type AppointmentRequest } from '../contact/appointment';
import { clinicFromForm, CLINIC_FIELDS, getAdminConfig, type AdminConfig } from '../dashboard/admin-config';
import { cleanValue } from '../dashboard/schema';
import type { Appointment, ClinicSettings, FeaturedService } from './collections';
import { editingEnabled, readFresh, withCollection, writeCollection } from './server';

/** The logic behind the dashboard's save and delete buttons. Pure functions of (collection, data). */

export interface ApiResult {
	status: number;
	body: Record<string, unknown>;
}

const ok = (body: Record<string, unknown> = { ok: true }, status = 200): ApiResult => ({ status, body });
const fail = (status: number, error: string, extra: Record<string, unknown> = {}): ApiResult => ({ status, body: { error, ...extra } });

const READ_ONLY = 'Editing is only available when the site runs on your own computer. Save changes locally, then deploy.';

async function contextFor() {
	const featured = await readFresh<FeaturedService[]>('featured-services');
	return { services: featured.map((service) => service.title) };
}

type Item = { id: string };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function listRecords(name: string): Promise<({ id: string } & Record<string, any>)[]> {
	if (!getAdminConfig(name)) throw new Error(`Unknown collection: ${name}`);
	return readFresh<Record<string, unknown>[]>(name) as Promise<({ id: string } & Record<string, any>)[]>; // eslint-disable-line @typescript-eslint/no-explicit-any
}

function withConfig(name: string): AdminConfig | ApiResult {
	return getAdminConfig(name) ?? fail(404, 'Unknown collection.');
}

const isResult = (value: AdminConfig | ApiResult): value is ApiResult => 'status' in value;

export async function createRecord(name: string, body: unknown): Promise<ApiResult> {
	if (!editingEnabled()) return fail(403, READ_ONLY);
	const config = withConfig(name);
	if (isResult(config)) return config;
	const { value, errors } = cleanValue(config.fields(await contextFor()), body);
	if (Object.keys(errors).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors });

	return withCollection(name, async () => {
		const items = await readFresh<Item[]>(name);
		const created = config.fromForm(value, undefined, items);
		let next = config.newestFirst ? [created, ...items] : [...items, created];
		if (config.afterSave) next = config.afterSave(next, created);
		await writeCollection(name, next);
		return ok({ id: created.id, item: created }, 201);
	});
}

export async function updateRecord(name: string, id: string, body: unknown): Promise<ApiResult> {
	if (!editingEnabled()) return fail(403, READ_ONLY);
	const config = withConfig(name);
	if (isResult(config)) return config;
	const { value, errors } = cleanValue(config.fields(await contextFor()), body);
	if (Object.keys(errors).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors });

	return withCollection(name, async () => {
		const items = await readFresh<Item[]>(name);
		const existing = items.find((item) => item.id === id);
		if (!existing) return fail(404, 'That record no longer exists.');
		const updated = config.fromForm(value, existing, items);
		let next = items.map((item) => (item.id === id ? updated : item));
		if (config.afterSave) next = config.afterSave(next, updated);
		await writeCollection(name, next);
		return ok({ id: updated.id, item: updated });
	});
}

export async function deleteRecord(name: string, id: string): Promise<ApiResult> {
	if (!editingEnabled()) return fail(403, READ_ONLY);
	const config = withConfig(name);
	if (isResult(config)) return config;
	return withCollection(name, async () => {
		const items = await readFresh<Item[]>(name);
		if (!items.some((item) => item.id === id)) return fail(404, 'That record no longer exists.');
		await writeCollection(
			name,
			items.filter((item) => item.id !== id),
		);
		return ok();
	});
}

export async function saveClinicSettings(body: unknown): Promise<ApiResult> {
	if (!editingEnabled()) return fail(403, READ_ONLY);
	const { value, errors } = cleanValue(CLINIC_FIELDS, body);
	if (Object.keys(errors).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors });
	return withCollection('clinic', async () => {
		const clinic: ClinicSettings = clinicFromForm(value);
		await writeCollection('clinic', clinic);
		return ok({ item: clinic });
	});
}

/** A booking request from the public form. Saved as a pending appointment for the doctor to confirm. */
export async function createWebsiteAppointment(request: AppointmentRequest & { website?: string }): Promise<ApiResult> {
	// Honeypot: real visitors never see this field. Pretend success so bots learn nothing.
	if (request.website && request.website.trim() !== '') return ok();
	if (!editingEnabled()) return fail(503, 'The server cannot store requests; use email instead.');

	const errors = validateAppointment(request);
	const { services } = await contextFor();
	if (!errors.service && !services.includes(request.service)) errors.service = 'Please choose a service from the list.';
	if (request.date && !/^\d{4}-\d{2}-\d{2}$/.test(request.date)) errors.date = 'Please choose a valid date.';
	if (request.name.length > 120 || request.message.length > 2000) errors.message = 'That message is too long.';
	if (Object.keys(errors).length > 0) return fail(422, 'Please check your details.', { errors });

	return withCollection('appointments', async () => {
		const items = await readFresh<Appointment[]>('appointments');
		const appointment: Appointment = {
			id: `apt-${Math.random().toString(36).slice(2, 10)}`,
			patient: request.name.trim(),
			service: request.service,
			date: request.date || '',
			time: '',
			status: 'pending',
			phone: '',
			email: request.email.trim(),
			note: request.message.trim(),
			source: 'website',
			createdAt: new Date().toISOString(),
		};
		await writeCollection('appointments', [appointment, ...items]);
		return ok({ id: appointment.id }, 201);
	});
}
