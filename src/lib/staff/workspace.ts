import { PERMISSION_MODULES, type ActionId, type ModuleId } from './permissions';

/**
 * What a compounder works on inside a module. MOCK: a few sample items per module and the five things an action can do
 * to them. Which actions are shown is decided by the permissions; this file only says what each action does.
 */

export interface WorkspaceItem {
	id: string;
	title: string;
	status: 'draft' | 'published';
}

/** The actions of a module besides viewing, in the module's own order. */
export function availableActions(module: ModuleId): ActionId[] {
	return (PERMISSION_MODULES.find((item) => item.id === module)?.actions ?? []).filter((action) => action !== 'view');
}

const item = (id: string, title: string, status: WorkspaceItem['status'] = 'published'): WorkspaceItem => ({ id, title, status });

const SAMPLES: Record<ModuleId, readonly WorkspaceItem[]> = {
	appointments: [item('a1', 'Stacy Mitchell, General Medicine', 'published'), item('a2', 'Robert Hayes, Hypertension care', 'draft'), item('a3', 'Laura Bennett, Chronic disease follow-up', 'draft')],
	patients: [item('p1', 'Amy Dunham'), item('p2', 'Daniel Ortiz'), item('p3', 'Susan Myers')],
	blog: [item('b1', 'Understanding diabetes: early signs and prevention'), item('b2', 'Managing high blood pressure', 'draft'), item('b3', 'Thyroid health: spotting problems early')],
	about: [item('ab1', 'Doctor biography'), item('ab2', 'Education and credentials', 'draft')],
	faq: [item('f1', 'How do I book an appointment?'), item('f2', 'Do you offer online consultations?'), item('f3', 'What should I bring to the first visit?', 'draft')],
	website: [item('w1', 'Home page services'), item('w2', 'Case study: type 2 diabetes', 'draft'), item('w3', 'Areas of expertise')],
	packages: [item('k1', 'Basic Consultation'), item('k2', 'Online Care Plan'), item('k3', 'Comprehensive Care', 'draft')],
	fees: [item('e1', 'Offline consultation fee'), item('e2', 'Online video consultation fee')],
	documents: [item('d1', 'Blood sugar report'), item('d2', 'Prescription, October visit'), item('d3', 'Chest X-ray', 'draft')],
	chambers: [item('c1', 'Popular Clinic'), item('c2', 'City Care Chamber')],
	reviews: [item('r1', 'Sarah L.: clear, calm and thorough'), item('r2', 'Michael R.: felt cared for', 'draft')],
};

export const sampleItems = (module: ModuleId): WorkspaceItem[] => SAMPLES[module].map((entry) => ({ ...entry }));

/**
 * Does one action to the items and returns the new list (the old one is never changed).
 * create/add put a new draft first, delete removes, publish switches draft and published, edit/update rename,
 * manage marks an item as handled. A title that is empty is ignored.
 */
export function applyAction(items: readonly WorkspaceItem[], action: ActionId, id?: string, text = '', now = 0): WorkspaceItem[] {
	const title = text.trim();
	if (action === 'create' || action === 'add') return title ? [{ id: `new-${now}`, title, status: 'draft' }, ...items] : (items as WorkspaceItem[]);
	if (action === 'delete') return items.filter((entry) => entry.id !== id);
	if (action === 'publish') return items.map((entry) => (entry.id === id ? { ...entry, status: entry.status === 'draft' ? 'published' : 'draft' } : entry));
	if (action === 'edit' || action === 'update') return items.map((entry) => (entry.id === id && title ? { ...entry, title } : entry));
	if (action === 'manage') return items.map((entry) => (entry.id === id ? { ...entry, status: 'published' } : entry));
	return items as WorkspaceItem[];
}
