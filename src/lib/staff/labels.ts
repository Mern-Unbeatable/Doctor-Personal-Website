import type { ActionId, ModuleId } from './permissions';

/** Words shown in the dashboard for each module and action. */
export const MODULE_LABELS: Record<ModuleId, string> = {
	appointments: 'Appointment Management',
	patients: 'Patient Management',
	blog: 'Blog Management',
	about: 'About Section Management',
	faq: 'FAQ Management',
	website: 'Website Content Management',
	packages: 'Package Management',
	fees: 'Consultation Fees Management',
	documents: 'Document Management',
	chambers: 'Chambers and Hours',
	reviews: 'Patient Reviews',
};

export const ACTION_LABELS: Record<ActionId, string> = {
	view: 'View',
	create: 'Create',
	add: 'Add',
	edit: 'Edit',
	update: 'Update',
	delete: 'Delete',
	publish: 'Publish',
	manage: 'Manage',
};
