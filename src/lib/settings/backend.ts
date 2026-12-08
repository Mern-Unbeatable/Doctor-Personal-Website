import { PATHS } from '../api/paths';
import { backendEnabled, callBackend } from '../auth/backend-server';
import type { SettingsRecord } from '../api/backend';
import type { WeeklySchedule } from '../chambers/content';
import { getFeePlans } from '../fees/backend';
import type { Locale } from '../i18n/locale';
import { getSocials, type SocialLinks } from '../store/collections';
import { onlineFeeText, toClinicView, toOnlineSchedule, type ClinicView } from './convert';

/**
 * Server-only. The clinic settings come from the separate backend (GET /api/settings, no token), read on the server so the
 * page arrives with them in it. The social links are still the website's own (see getSocials). The online fee is the price
 * of the online plans on the Fees list.
 */

export async function fetchSettingsRecord(): Promise<SettingsRecord | null> {
	if (!backendEnabled()) return null;
	const answer = await callBackend(PATHS.backend.settings);
	const item = answer.data as Partial<SettingsRecord>;
	return answer.status === 200 && typeof item.clinicEmail === 'string' && Array.isArray(item.addresses) ? (item as SettingsRecord) : null;
}

/** The contact details and tables (from the backend) with the social links (the website's own). */
export async function getClinic(locale: Locale = 'en'): Promise<ClinicView & SocialLinks> {
	return { ...toClinicView(await fetchSettingsRecord(), locale), ...getSocials(locale) };
}

/** The hours the online video consultation can be booked. */
export async function getOnlineSchedule(): Promise<WeeklySchedule> {
	return toOnlineSchedule(await fetchSettingsRecord());
}

/** The online fee text and the hours, for the booking form and the chamber cards. */
export async function getOnlineConsultation(locale: Locale = 'en'): Promise<{ fee: string; schedule: WeeklySchedule }> {
	const [record, plans] = await Promise.all([fetchSettingsRecord(), getFeePlans(locale)]);
	return { fee: onlineFeeText(plans), schedule: toOnlineSchedule(record) };
}
