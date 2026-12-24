import { PATHS } from '../api/paths';
import { backendEnabled, callBackend } from '../auth/backend-server';
import type { SettingsRecord } from '../api/backend';
import type { WeeklySchedule } from '../chambers/content';
import { getFeePlans } from '../fees/backend';
import type { Locale } from '../i18n/locale';
import { getSocials, type SocialLinks } from '../store/collections';
import { onlineFeeText, socialsFromApi, toClinicView, toDoctorProfile, toOnlineSchedule, type ClinicView, type DoctorProfile } from './convert';

/**
 * Server-only. The clinic settings come from the separate backend (GET /api/settings, no token), read on the server so the
 * page arrives with them in it. Social icons are `socialLinks` on that same answer (`CONTACT` on the contact page, `FOOTER` in the footer).
 * The online fee is the price of the online plans on the Fees list.
 */

export async function fetchSettingsRecord(): Promise<SettingsRecord | null> {
	if (!backendEnabled()) return null;
	const answer = await callBackend(PATHS.backend.settings, { unwrapList: true });
	const item = answer.data as Partial<SettingsRecord>;
	return answer.status === 200 && typeof item.clinicEmail === 'string' && Array.isArray(item.addresses) ? (item as SettingsRecord) : null;
}

/** Contact details, tables and social icons, all from GET /api/settings. */
export async function getClinic(locale: Locale = 'en'): Promise<ClinicView & SocialLinks> {
	const record = await fetchSettingsRecord();
	const socials = record ? socialsFromApi(record.socialLinks, locale) : backendEnabled() ? { contactSocials: [], footerSocials: [] } : getSocials(locale);
	return { ...toClinicView(record, locale), ...socials };
}

/** The hours the online video consultation can be booked. */
export async function getOnlineSchedule(): Promise<WeeklySchedule> {
	return toOnlineSchedule(await fetchSettingsRecord());
}

/** The doctor's public profile (name, degrees, specialty, BMDC reg. no.) from GET /api/settings. */
export async function getDoctorProfile(locale: Locale = 'en'): Promise<DoctorProfile> {
	return toDoctorProfile(await fetchSettingsRecord(), locale);
}

/** The online fee text and the hours, for the booking form and the chamber cards. */
export async function getOnlineConsultation(locale: Locale = 'en'): Promise<{ fee: string; schedule: WeeklySchedule }> {
	const [record, plans] = await Promise.all([fetchSettingsRecord(), getFeePlans(locale)]);
	return { fee: onlineFeeText(plans), schedule: toOnlineSchedule(record) };
}
