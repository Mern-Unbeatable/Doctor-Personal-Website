import { validateAppointment, type AppointmentRequest } from '../contact/appointment';
import type { AboutPage } from '../about/page';
import { ABOUT_BN_FIELDS, ABOUT_FIELDS, clinicFromForm, clinicProblems, CLINIC_BN_FIELDS, CLINIC_FIELDS, getAdminConfig, type AdminConfig } from '../dashboard/admin-config';
import { cleanValue as cleanSchemaValue, mergeHeld, mergeShared, splitShared, type Field } from '../dashboard/schema';
import { sanitizeRich } from '../rich-text/sanitize';
import { isLocale, type Locale } from '../i18n/locale';
import type { Chamber } from '../chambers/content';
import { ONLINE_SOURCE_ID, ONLINE_SOURCE_NAME } from '../finance/finance';
import type { Appointment, ClinicSettings, FeaturedService } from './collections';
import { editingEnabled, readFresh, withCollection, writeCollection } from './server';

/** The logic behind the dashboard's save and delete buttons. Pure functions of (collection, data). */

/** Every form is cleaned with the rich text sanitizer, so editor HTML is never saved as sent. */
const cleanValue = (fields: readonly Field[], body: unknown) => cleanSchemaValue(fields, body, '', sanitizeRich);

export interface ApiResult {
	status: number;
	body: Record<string, unknown>;
}

const ok = (body: Record<string, unknown> = { ok: true }, status = 200): ApiResult => ({ status, body });
const fail = (status: number, error: string, extra: Record<string, unknown> = {}): ApiResult => ({ status, body: { error, ...extra } });

const READ_ONLY = 'Editing is turned off on this server (read-only hosting, or CONTENT_EDITING=off).';

/** Other collections a record is connected to (a home service card opens the service page with its title). */
async function relatedFor(name: string) {
	if (name === 'income') return { services: [], sources: (await contextFor()).sources };
	return name === 'featured-services' ? { services: await readFresh<{ title: string; href: string }[]>('services') } : undefined;
}

/** The cleaned form values with the problems of its single fields and of the config's own checks. */
function checkedForm(config: AdminConfig, ctx: Awaited<ReturnType<typeof contextFor>>, body: unknown) {
	const { value, errors } = cleanValue(config.fields(ctx), body);
	return { value, errors: { ...errors, ...(Object.keys(errors).length === 0 ? config.validate?.(value) : {}) } };
}

async function contextFor() {
	const featured = await readFresh<FeaturedService[]>('featured-services');
	const chambers = await readFresh<Chamber[]>('chambers');
	return {
		services: featured.map((service) => service.title),
		// Income is kept for every chamber and for the online clinic.
		sources: [...chambers.map((chamber) => ({ id: chamber.id, name: chamber.name })), { id: ONLINE_SOURCE_ID, name: ONLINE_SOURCE_NAME }],
	};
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
	const { value, errors } = checkedForm(config, await contextFor(), body);
	if (Object.keys(errors).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors });

	return withCollection(name, async () => {
		const items = await readFresh<Item[]>(name);
		const created = config.fromForm(value, undefined, items, await relatedFor(name));
		let next = config.newestFirst ? [created, ...items] : [...items, created];
		if (config.afterSave) next = config.afterSave(next, created);
		await writeCollection(name, next);
		return ok({ id: created.id, item: created }, 201);
	});
}

/** Moves a record one place up or down, among the records of its own kind (see `reorder` in the config). */
export async function moveRecord(name: string, id: string, direction: string): Promise<ApiResult> {
	if (!editingEnabled()) return fail(403, READ_ONLY);
	const config = withConfig(name);
	if (isResult(config)) return config;
	if (!config.reorder) return fail(400, 'This list has no order to change.');
	if (direction !== 'up' && direction !== 'down') return fail(400, 'Use up or down.');
	const { groupOf } = config.reorder;
	const step = direction === 'up' ? -1 : 1;

	return withCollection(name, async () => {
		const items = await readFresh<Item[]>(name);
		const index = items.findIndex((item) => item.id === id);
		if (index < 0) return fail(404, 'That record no longer exists.');
		let target = index + step;
		while (items[target] && groupOf(items[target] as never) !== groupOf(items[index] as never)) target += step;
		// already first or last of its kind: nothing to do
		if (!items[target]) return ok();
		const next = [...items];
		[next[index], next[target]] = [next[target]!, next[index]!];
		await writeCollection(name, next);
		return ok({ ids: next.map((item) => item.id) });
	});
}

/** `language` "bn" saves the Bangla version of the record; the default saves the English record itself. */
export async function updateRecord(name: string, id: string, body: unknown, language: Locale = 'en'): Promise<ApiResult> {
	if (!isLocale(language)) return fail(400, 'Unknown language.');
	if (!editingEnabled()) return fail(403, READ_ONLY);
	const config = withConfig(name);
	if (isResult(config)) return config;
	if (language === 'bn') return saveBangla(name, id, config, body);
	const { value, errors } = checkedForm(config, await contextFor(), body);
	if (Object.keys(errors).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors });

	return withCollection(name, async () => {
		const items = await readFresh<Item[]>(name);
		const existing = items.find((item) => item.id === id);
		if (!existing) return fail(404, 'That record no longer exists.');
		const updated = config.fromForm(value, existing, items, await relatedFor(name));
		// The Bangla version is not part of the English form, so it must survive an English edit.
		if ('bn' in existing) (updated as Item & { bn?: unknown }).bn = (existing as Item & { bn?: unknown }).bn;
		let next = items.map((item) => (item.id === id ? updated : item));
		if (config.afterSave) next = config.afterSave(next, updated);
		await writeCollection(name, next);
		return ok({ id: updated.id, item: updated });
	});
}

/**
 * Saves the Bangla text of one record. The fields that are the same in both languages (a picture, a price, a rating)
 * are shown in the Bangla tab too: they are saved on the record itself, checked like an English save.
 */
async function saveBangla(name: string, id: string, config: AdminConfig, body: unknown): Promise<ApiResult> {
	if (!config.bn) return fail(400, 'This content has no Bangla version.');
	const bnForm = config.bn;
	const { value, errors } = cleanValue(bnForm.fields, body);
	if (Object.keys(errors).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors });

	return withCollection(name, async () => {
		const items = await readFresh<Item[]>(name);
		const existing = items.find((item) => item.id === id);
		if (!existing) return fail(404, 'That record no longer exists.');
		const before = (existing as Item & { bn?: unknown }).bn;
		const { own, shared } = splitShared(bnForm.fields, value, before, body);
		// Bangla the form no longer shows (the fee's "/ভিজিট") is kept as it was.
		const kept = { ...(typeof before === 'object' && before !== null && !Array.isArray(before) ? (before as Record<string, unknown>) : {}), ...own };
		const bn = bnForm.normalize ? bnForm.normalize(kept) : kept;
		let record: Item = existing;
		if (shared) {
			const ctx = await contextFor();
			const englishForm = mergeShared(bnForm.fields, mergeHeld(config.fields(ctx), config.toForm(existing)), shared);
			const checked = checkedForm(config, ctx, englishForm);
			if (Object.keys(checked.errors).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors: checked.errors });
			record = config.fromForm(checked.value, existing, items, await relatedFor(name));
		}
		const updated = { ...record, id: existing.id, bn };
		let next = items.map((item) => (item.id === id ? updated : item));
		if (shared && config.afterSave) next = config.afterSave(next, updated);
		await writeCollection(name, next);
		return ok({ id, item: updated });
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

export async function saveClinicSettings(body: unknown, language: Locale = 'en'): Promise<ApiResult> {
	if (!isLocale(language)) return fail(400, 'Unknown language.');
	if (!editingEnabled()) return fail(403, READ_ONLY);
	const bangla = language === 'bn';
	const cleaned = cleanValue(bangla ? CLINIC_BN_FIELDS : CLINIC_FIELDS, body);
	const { value } = cleaned;
	const errors = { ...cleaned.errors, ...(!bangla && Object.keys(cleaned.errors).length === 0 ? clinicProblems(value) : {}) };
	if (Object.keys(errors).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors });
	return withCollection('clinic', async () => {
		const current = await readFresh<ClinicSettings>('clinic');
		// An English save keeps the saved Bangla; a Bangla save keeps the English.
		const clinic: ClinicSettings = bangla ? { ...current, bn: value } : { ...clinicFromForm(value), ...('bn' in current ? { bn: current.bn } : {}) };
		await writeCollection('clinic', clinic);
		return ok({ item: clinic });
	});
}

/**
 * Saves the About page. The English tab replaces the English text and keeps the saved Bangla; the Bangla tab replaces
 * only the Bangla.
 */
export async function saveAboutPage(body: unknown, language: Locale = 'en'): Promise<ApiResult> {
	if (!isLocale(language)) return fail(400, 'Unknown language.');
	if (!editingEnabled()) return fail(403, READ_ONLY);
	const bangla = language === 'bn';
	const { value, errors } = cleanValue(bangla ? ABOUT_BN_FIELDS : ABOUT_FIELDS, body);
	if (Object.keys(errors).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors });
	return withCollection('about', async () => {
		const current = await readFresh<AboutPage>('about');
		const about = (bangla ? { ...current, bn: value } : { ...(value as unknown as Omit<AboutPage, 'bn'>), ...('bn' in current ? { bn: current.bn } : {}) }) as AboutPage;
		await writeCollection('about', about);
		return ok({ item: about });
	});
}

/** A booking request from the public form. Saved as a pending appointment for the doctor to confirm. */
export async function createWebsiteAppointment(request: AppointmentRequest & { website?: string }): Promise<ApiResult> {
	// Honeypot: real visitors never see this field. Pretend success so bots learn nothing.
	if (request.website && request.website.trim() !== '') return ok();
	if (!editingEnabled()) return fail(503, 'The server cannot store requests; use email instead.');

	const errors = validateAppointment({ ...request, phone: typeof request.phone === 'string' ? request.phone : '' });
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
			phone: typeof request.phone === 'string' ? request.phone.trim() : '',
			email: request.email.trim(),
			note: request.message.trim(),
			source: 'website',
			createdAt: new Date().toISOString(),
		};
		await writeCollection('appointments', [appointment, ...items]);
		return ok({ id: appointment.id }, 201);
	});
}
