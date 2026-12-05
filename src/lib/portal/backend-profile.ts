import type { Profile, ProfileChanges } from '../api/backend';
import { BLOOD_GROUPS, EMPTY_PROFILE, GENDERS, type BloodGroup, type Gender, type PatientProfile } from './profile';

/** The patient profile as the backend writes it: capital words (MALE) and blood groups spelled out (O_POSITIVE). */
const bloodToBackend = (group: BloodGroup): string => group.replace('+', '_POSITIVE').replace('-', '_NEGATIVE');
const bloodFromBackend = (value: unknown): BloodGroup | '' => BLOOD_GROUPS.find((group) => bloodToBackend(group) === value) ?? '';
const genderFromBackend = (value: unknown): Gender | '' => GENDERS.find((gender) => gender.toUpperCase() === value) ?? '';
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/** What the backend knows about the patient, as the profile form shows it. */
export function fromBackendProfile(source: Profile): PatientProfile {
	const p = source.profile as Record<string, unknown>;
	return {
		...EMPTY_PROFILE,
		fullName: text(p.fullName),
		email: text(p.email),
		dateOfBirth: text(p.dateOfBirth),
		gender: genderFromBackend(p.gender),
		bloodGroup: bloodFromBackend(p.bloodGroup),
		address: text(p.address),
		emergencyName: text(p.emergencyContactName),
		emergencyPhone: text(p.emergencyContactPhone),
	};
}

/**
 * The fields to send when the form is saved. Only the fields that have something in them are sent: the backend refuses an
 * empty value for some of them (a blood group or a gender that is not one of its words).
 */
export function toBackendChanges(profile: PatientProfile): ProfileChanges {
	const changes: ProfileChanges = {};
	if (profile.fullName) changes.fullName = profile.fullName;
	if (profile.email) changes.email = profile.email;
	if (profile.dateOfBirth) changes.dateOfBirth = profile.dateOfBirth;
	if (profile.gender) changes.gender = profile.gender.toUpperCase() as ProfileChanges['gender'];
	if (profile.bloodGroup) changes.bloodGroup = bloodToBackend(profile.bloodGroup);
	if (profile.address) changes.address = profile.address;
	if (profile.emergencyName) changes.emergencyContactName = profile.emergencyName;
	if (profile.emergencyPhone) changes.emergencyContactPhone = profile.emergencyPhone;
	return changes;
}
