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

/** One line under each area on the Compounders page: what ticking it lets the compounder do. */
export const MODULE_HINTS: Record<ModuleId, string> = {
	appointments: 'See, add, confirm and cancel bookings.',
	patients: 'Patient records and the Patient Care page.',
	collections: 'Record what patients pay at their chamber.',
	documents: 'Nothing opens with this yet.',
	messages: 'Read and answer chats with patients.',
	finance: 'The income book, totals and charts.',
	blog: 'Blog articles and health videos.',
	about: 'The About page: the story, plans and chambers.',
	website: 'Services, expertise and case studies.',
	packages: 'The fee plans shown on the website.',
	fees: 'Consultation fees.',
	chambers: 'Chambers, opening hours and hospital charge.',
	reviews: 'Patient reviews shown on the website.',
	faq: 'Questions and answers on the website.',
	settings: 'Contact details, booking table and online fee.',
};

/** The areas in groups, in the order the Compounders page shows them. Every area is in exactly one group. */
export const MODULE_GROUPS: readonly { id: string; label: string; modules: readonly ModuleId[] }[] = [
	{ id: 'clinic', label: 'Clinic work', modules: ['appointments', 'patients', 'collections', 'documents', 'messages', 'finance'] },
	{ id: 'website', label: 'Website content', modules: ['blog', 'about', 'website', 'packages', 'fees', 'chambers', 'reviews', 'faq'] },
	{ id: 'account', label: 'Account', modules: ['settings'] },
];
