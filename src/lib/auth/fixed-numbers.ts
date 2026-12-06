/**
 * The doctor's, the first compounder's and the demonstration patient's numbers. They no longer sign anyone in (the backend does
 * that): they are the doctor's WhatsApp number, the first compounder the site starts with, and the patient the portal's sample
 * data belongs to. COMPOUNDER_PHONE and COMPOUNDER_EMAIL can change the compounder.
 */
export const FIXED_NUMBERS = {
	doctor: '+8801680092066',
	compounder: '+8801771771916',
	compounderEmail: 'compounder@gmail.com',
	patient: '+8801680092067',
} as const;

/** The setting when it has something in it, otherwise the fixed value. */
export const orFixed = (setting: string | undefined, fixed: string): string => setting?.trim() || fixed;
