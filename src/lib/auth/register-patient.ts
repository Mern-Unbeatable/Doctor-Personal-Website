import { editingEnabled, readFresh, withCollection, writeCollection } from '../store/server';
import type { Patient } from '../store/collections';
import { findAccount } from './patient-accounts';
import { addPatientAccount, readPatientAccounts } from './patient-accounts-store';

const digitsOf = (phone: string): string => phone.replace(/\D/g, '');

/**
 * Signs a new patient up: saves the account and puts the patient in the doctor's Patients list (with what is known: the
 * name and the number), so the doctor sees who joined. Returns created false when the number is already registered.
 */
export async function registerPatient(name: string, phone: string): Promise<{ created: boolean; phone: string }> {
	const { created, account } = await addPatientAccount(name, phone);
	if (created && editingEnabled()) {
		await withCollection('patients', async () => {
			const list = await readFresh<Patient[]>('patients');
			if (list.some((patient) => digitsOf(patient.phone) === digitsOf(account.phone))) return;
			const patient: Patient = { id: `pat-${account.id}`, name: account.name, age: 0, gender: 'Other', phone: account.phone, email: '', condition: '', visitType: 'offline', notes: 'Signed up on the website.', visits: 0, lastVisit: '' };
			await writeCollection('patients', [patient, ...list]);
		});
	}
	return { created, phone: account.phone };
}

export { findAccount, readPatientAccounts };
