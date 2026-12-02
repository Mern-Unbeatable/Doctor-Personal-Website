import type { ModuleId } from './permissions';

/** Words shown in the dashboard for each module and action. */
export const MODULE_LABELS: Record<ModuleId, string> = {
	appointments: 'Appointment Management',
	patients: 'Patient Management',
	blog: 'Blog and Health Videos',
	about: 'About Section Management',
	faq: 'FAQ Management',
	website: 'Website Content Management',
	packages: 'Package Management',
	fees: 'Consultation Fees Management',
	documents: 'Document Management',
	chambers: 'Chambers and Hours',
	reviews: 'Patient Reviews',
	collections: 'Patient Collections',
	finance: 'Finance and Income',
	messages: 'Messages with Patients',
	settings: 'Clinic Settings',
};
