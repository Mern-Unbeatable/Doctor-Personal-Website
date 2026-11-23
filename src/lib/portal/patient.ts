import { FIXED_NUMBERS } from '../auth/fixed-numbers';

/**
 * The one patient the dashboards are connected for. The patient signs in with this number, and the doctor's Patients list
 * puts the "Send document" button on the row with the same number. Other patients are not connected to a portal login.
 */
export const PORTAL_PATIENT_PHONE = FIXED_NUMBERS.patient;

const digitsOf = (phone: string): string => phone.replace(/[^0-9]/g, '');
/** The number without the country code or the 0 in front, so "+880 1680-092067" and "01680092067" match. */
const nationalPart = (phone: string): string => digitsOf(phone).slice(-10);

/** Is this phone number the portal patient's? */
/** Are these two phone numbers the same, however they are written? */
export const samePhone = (a: string, b: string): boolean => (digitsOf(a).length >= 10 && digitsOf(b).length >= 10 ? nationalPart(a) === nationalPart(b) : a === b);

export const isPortalPatient = (phone: string): boolean => digitsOf(phone).length >= 10 && nationalPart(phone) === nationalPart(PORTAL_PATIENT_PHONE);
