import type { SettingsRecord } from '../api/backend';

/** Test-only: the settings as the backend answers (the website ships with none). */
export const SETTINGS_RECORD: SettingsRecord = {
	id: 'settings-1',
	doctorId: 'doctor-1',
	clinicEmail: 'clinic@example.com',
	clinicPhone: '01712345678',
	addresses: [
		{ id: 'a1', line: { en: '120 Market Street', bn: '১২০ মার্কেট স্ট্রিট' }, sortOrder: 0 },
		{ id: 'a2', line: { en: 'San Francisco, CA', bn: '' }, sortOrder: 1 },
	],
	openingHours: [{ id: 'h1', daysLabel: { en: 'Mon - Fri', bn: 'সোম - শুক্র' }, hoursLabel: { en: '10:00 AM - 05:00 PM', bn: '' }, sortOrder: 0 }],
	onlineFeeText: null,
	onlineOpenDays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'],
	onlineOpensAt: '10:00',
	onlineClosesAt: '17:00',
	appointmentTimings: [{ id: 't1', daysLabel: { en: 'Sat - Sun', bn: '' }, placeLabel: { en: 'City Care Chamber', bn: 'সিটি কেয়ার চেম্বার' }, timingLabel: { en: '10:00 AM - 02:00 PM', bn: '' }, sortOrder: 0 }],
	socialLinks: [],
	hasBangla: true,
	updatedAt: '2026-12-07T00:00:00.000Z',
};

/** Test-only: the settings the website used to ship with (the contact page, the booking table and the online hours), in both languages. */
export const WEBSITE_SETTINGS_RECORD: SettingsRecord = {
	id: 'settings-website',
	doctorId: 'doctor-1',
	clinicEmail: 'hello@drkamrul.com',
	clinicPhone: '+6232 1151 2211',
	addresses: [{ id: 'a1', line: { en: 'California, US', bn: 'ক্যালিফোর্নিয়া, যুক্তরাষ্ট্র' }, sortOrder: 0 }],
	openingHours: [
		{ id: 'h1', daysLabel: { en: 'Monday-Friday', bn: 'সোম-শুক্রবার' }, hoursLabel: { en: '11AM-7PM', bn: 'সকাল ১১টা-সন্ধ্যা ৭টা' }, sortOrder: 0 },
		{ id: 'h2', daysLabel: { en: 'Sunday', bn: 'রবিবার' }, hoursLabel: { en: '11AM-2PM', bn: 'সকাল ১১টা-দুপুর ২টা' }, sortOrder: 1 },
	],
	onlineFeeText: null,
	onlineOpenDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
	onlineOpensAt: '09:00',
	onlineClosesAt: '17:00',
	appointmentTimings: [
		{ id: 't1', daysLabel: { en: 'Monday-Friday', bn: 'সোম-শুক্রবার' }, placeLabel: { en: 'Popular Clinic', bn: 'পপুলার ক্লিনিক' }, timingLabel: { en: '11AM-7PM', bn: 'সকাল ১১টা-সন্ধ্যা ৭টা' }, sortOrder: 0 },
		{ id: 't2', daysLabel: { en: 'Sunday', bn: 'রবিবার' }, placeLabel: { en: 'Close', bn: 'বন্ধ' }, timingLabel: { en: '11AM-2PM', bn: 'সকাল ১১টা-দুপুর ২টা' }, sortOrder: 1 },
	],
	socialLinks: [],
	hasBangla: true,
	updatedAt: '2026-12-07T00:00:00.000Z',
};
