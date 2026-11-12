import type { BlogPost } from '../blog/content';
import type { CaseStudy } from '../case-studies/content';
import type { ExpertiseCard } from '../expertise/content';
import type { FaqItem } from '../faq/content';
import type { FeePlan } from '../fees/content';
import type { PatientReview } from '../reviews/content';
import type { ServicesPageCard } from '../services-page/content';
import type { Appointment, ClinicSettings, FeaturedService, Patient } from '../store/collections';
import { emptyValue, slugify, uniqueSlug, type Field, type TextField, type Values } from './schema';

/** Everything the dashboard needs to list, edit, create and delete one kind of record. */

export interface Column<T> {
	label: string;
	value: (item: T) => string;
	kind?: 'strong' | 'text' | 'badge' | 'thumb';
	/** For kind "badge": which palette tone to use. */
	tone?: (item: T) => 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'published';
}

/** Other website content that a record is connected to automatically. */
export interface AdminRelated {
	services: readonly { title: string; href: string }[];
}

const sameTitle = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Where a home service card opens. The doctor never types an address: the card opens the service page with the same
 * title, and the Services list page when there is none. A card whose title did not change keeps the link it has.
 */
export function homeServiceHref(title: string, existing: { title: string; href: string } | undefined, related?: AdminRelated): string {
	if (existing && sameTitle(existing.title, title)) return existing.href;
	return related?.services.find((service) => sameTitle(service.title, title))?.href ?? '/services';
}

export interface AdminContext {
	/** Service names for the appointment dropdown. */
	services: readonly string[];
}

export interface AdminConfig<T extends { id: string } = { id: string }> {
	name: string;
	label: string;
	singular: string;
	description: string;
	group: 'clinic' | 'website';
	icon: 'calendar' | 'users' | 'stethoscope' | 'file' | 'star' | 'mail' | 'settings' | 'grid';
	/** New records go to the top of the list (newest first) instead of the end. */
	newestFirst?: boolean;
	fields: (ctx: AdminContext) => Field[];
	toForm: (item: T) => Values;
	/** `related` holds other collections a record may need (for example the service pages a home service card links to). */
	fromForm: (values: Values, existing: T | undefined, all: readonly T[], related?: AdminRelated) => T;
	columns: Column<T>[];
	searchText: (item: T) => string;
	/** Path on the public website for "View on site". */
	publicPath?: (item: T) => string;
	/** Status tabs above the list. */
	filter?: { options: readonly { value: string; label: string }[]; of: (item: T) => string };
	/** Hook to keep a collection consistent after a save (for example only one featured plan). */
	afterSave?: (items: T[], saved: T) => T[];
	/** Prefix used when a new record gets an id that is not derived from its title. */
	randomIdPrefix?: string;
	/**
	 * The Bangla version of the record: the text fields only, written like the record itself, so the saved
	 * `bn` can be laid straight over the English record. Nothing here is required.
	 */
	bn?: BanglaForm;
}

export interface BanglaForm {
	fields: Field[];
	/** Fills in anything that follows from the other Bangla text (a full headline, for example). */
	normalize?: (value: Values) => Values;
}

const imageField = (key = 'image', label = 'Image', required = true): Field => ({
	key,
	label,
	type: 'image',
	required,
	hint: 'Click Upload photo to choose a picture. It is resized automatically.',
});

type TextExtra = Partial<Omit<TextField, 'type' | 'key' | 'label'>>;

const text = (key: string, label: string, extra: TextExtra = {}): Field => ({
	key,
	label,
	type: 'text',
	...extra,
});

const area = (key: string, label: string, extra: TextExtra = {}): Field => ({
	key,
	label,
	type: 'textarea',
	rows: 4,
	...extra,
});

const lines = (key: string, label: string, hint = 'One item per line.'): Field => ({ key, label, type: 'lines', hint });

const IMAGE_SIDE: Field = {
	key: 'imageSide',
	label: 'Image side',
	type: 'select',
	options: [
		{ value: 'right', label: 'Right' },
		{ value: 'left', label: 'Left' },
	],
};

const SECTION_FIELDS: Field[] = [text('heading', 'Heading', { required: true }), area('body', 'Text', { required: true })];

const SPLIT_FIELDS: Field[] = [
	text('heading', 'Heading', { required: true }),
	text('lead', 'Lead-in sentence'),
	lines('items', 'List items'),
	text('closing', 'Closing sentence'),
	IMAGE_SIDE,
	imageField(),
];

const asString = (value: unknown): string => (typeof value === 'string' ? value : '');
const asArray = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
const slugsOf = (items: readonly { slug?: string; id: string }[], except?: string) =>
	items.filter((item) => item.id !== except).map((item) => item.slug ?? item.id);

// ---------------------------------------------------------------------------
// Bangla forms: only the text, in the same shape as the record
// ---------------------------------------------------------------------------

const altGroup = (): Field => ({
	key: 'image',
	label: 'Image description',
	type: 'group',
	fields: [text('alt', 'Description (read aloud by screen readers)')],
});

/** Rows that follow the English rows one to one, so none can be added or removed here. */
const rows = (key: string, label: string, itemLabel: string, fields: Field[]): Field => ({ key, label, type: 'repeater', itemLabel, fixed: true, fields });

const SAME_LINES = 'To add or remove an item, use the English tab.';

const BANGLA_FORMS: Record<string, BanglaForm> = {
	blog: {
		fields: [
			text('titleLead', 'Title (bold part)'),
			text('titleRest', 'Title (light part)'),
			text('meta', 'Date and read time', { hint: 'Example: ২৭ জানুয়ারি, ২০২৫ | ৪ মিনিটের পাঠ' }),
			area('intro', 'Introduction'),
			altGroup(),
			rows('sections', 'Text sections', 'Section', [text('heading', 'Heading'), area('body', 'Text')]),
			rows('splitSections', 'Image + list sections', 'Image section', [text('heading', 'Heading'), text('lead', 'Lead-in sentence'), lines('items', 'List items', SAME_LINES), text('closing', 'Closing sentence'), altGroup()]),
			rows('listSections', 'List sections', 'List section', [text('heading', 'Heading'), text('lead', 'Lead-in sentence'), lines('items', 'List items', SAME_LINES), text('closing', 'Closing sentence')]),
		],
		normalize: (value) => ({ ...value, title: [value.titleLead, value.titleRest].filter((part) => typeof part === 'string' && part !== '').join(' ') }),
	},
	'case-studies': {
		fields: [
			text('title', 'Title'),
			altGroup(),
			rows('sections', 'Sections', 'Section', [text('heading', 'Heading'), area('body', 'Text'), area('more', 'More text')]),
			{ key: 'plan', label: 'Treatment plan', type: 'group', fields: [text('heading', 'Heading'), text('lead', 'Lead-in sentence'), lines('items', 'Plan items', SAME_LINES), altGroup()] },
			rows('closing', 'Closing sections', 'Section', [text('heading', 'Heading'), area('body', 'Text'), area('more', 'More text')]),
		],
	},
	services: {
		fields: [
			text('title', 'Service name'),
			altGroup(),
			{ key: 'paragraphs', label: 'Introduction paragraphs', type: 'paragraphs', hint: 'Separate paragraphs with a blank line, in the same order as the English.' },
			lines('includes', 'What this service includes', SAME_LINES),
			{ key: 'audience', label: 'Who this service is for', type: 'group', fields: [lines('items', 'List items', SAME_LINES), altGroup()] },
			area('approach', 'Consultation approach'),
			area('approachMore', 'Consultation approach (second paragraph)'),
			{ key: 'whyChoose', label: 'Why choose this service', type: 'group', fields: [text('heading', 'Heading'), lines('items', 'List items', SAME_LINES), altGroup()] },
		],
	},
	'featured-services': { fields: [text('title', 'Title'), altGroup()] },
	expertise: {
		fields: [
			text('title', 'Title'),
			altGroup(),
			area('intro', 'Introduction'),
			rows('sections', 'Text sections', 'Section', [text('heading', 'Heading'), area('body', 'Text')]),
			rows('splits', 'Image + list sections', 'Image section', [text('heading', 'Heading'), text('lead', 'Lead-in sentence'), lines('items', 'List items', SAME_LINES), text('closing', 'Closing sentence'), altGroup()]),
			{ key: 'note', label: 'Closing note', type: 'group', fields: [text('heading', 'Heading'), area('body', 'Text')] },
		],
	},
	fees: {
		fields: [
			text('name', 'Plan name'),
			text('period', 'Per'),
			text('includesLabel', 'List heading'),
			lines('features', 'What is included', SAME_LINES),
			{ key: 'cta', label: 'Button', type: 'group', fields: [text('label', 'Button text')] },
		],
	},
	reviews: { fields: [area('quote', 'Review'), text('name', 'Patient name'), text('role', 'Label')] },
	faq: { fields: [text('question', 'Question'), area('answer', 'Answer')] },
};

function ensureSlug(title: string, existing: { slug: string } | undefined, all: readonly { slug: string; id: string }[]): string {
	return existing?.slug ?? uniqueSlug(slugify(title), slugsOf(all));
}

// ---------------------------------------------------------------------------
// Blog
// ---------------------------------------------------------------------------

const blog: AdminConfig<BlogPost> = {
	name: 'blog',
	label: 'Blog',
	singular: 'blog post',
	description: 'Articles shown on the Blog page. New posts appear first.',
	group: 'website',
	icon: 'file',
	newestFirst: true,
	fields: () => [
		text('titleLead', 'Title (bold part)', { required: true, hint: 'The first, bold part of the headline.' }),
		text('titleRest', 'Title (light part)', { hint: 'The lighter second part. Leave empty if the title is one phrase.' }),
		text('date', 'Date', { required: true, placeholder: 'February 10, 2025' }),
		text('readTime', 'Read time', { required: true, placeholder: '5 min read' }),
		imageField(),
		area('intro', 'Introduction', { required: true, rows: 4 }),
		{ key: 'sections', label: 'Text sections', type: 'repeater', itemLabel: 'Section', min: 1, fields: SECTION_FIELDS },
		{
			key: 'splitSections',
			label: 'Image + list sections',
			type: 'repeater',
			itemLabel: 'Image section',
			fields: [{ key: 'afterSectionIndex', label: 'Show after text section number (1 = first)', type: 'number', min: 1, max: 20 }, ...SPLIT_FIELDS],
		},
		{
			key: 'listSections',
			label: 'List sections',
			type: 'repeater',
			itemLabel: 'List section',
			fields: [
				{ key: 'afterSectionIndex', label: 'Show after text section number (1 = first)', type: 'number', min: 1, max: 20 },
				text('heading', 'Heading', { required: true }),
				text('lead', 'Lead-in sentence'),
				lines('items', 'List items'),
				text('closing', 'Closing sentence'),
			],
		},
	],
	toForm: (post) => {
		const [date = '', readTime = ''] = post.meta.split(' | ');
		return {
			titleLead: post.titleLead,
			titleRest: post.titleRest,
			date,
			readTime,
			image: post.image,
			intro: post.intro,
			sections: post.sections,
			splitSections: (post.splitSections ?? []).map((s) => ({ ...s, afterSectionIndex: s.afterSectionIndex + 1, imageSide: s.imageSide ?? 'right' })),
			listSections: (post.listSections ?? []).map((s) => ({ ...s, afterSectionIndex: s.afterSectionIndex + 1 })),
		};
	},
	fromForm: (v, existing, all) => {
		const titleLead = asString(v.titleLead);
		const titleRest = asString(v.titleRest);
		const base = [titleLead, titleRest].filter(Boolean).join(' ');
		// The Figma posts end their detail-page headline with a full stop; keep it when editing.
		const title = existing?.title.endsWith('.') && !base.endsWith('.') ? `${base}.` : base;
		const slug = ensureSlug(base, existing, all);
		return {
			id: existing?.id ?? slug,
			slug,
			titleLead,
			titleRest,
			title,
			href: `/blog/${slug}`,
			meta: `${asString(v.date)} | ${asString(v.readTime)}`,
			image: v.image as BlogPost['image'],
			intro: asString(v.intro),
			sections: asArray(v.sections),
			splitSections: asArray<Record<string, unknown>>(v.splitSections).map((s) => ({
				...(s as object),
				afterSectionIndex: Math.max(0, Number(s.afterSectionIndex) - 1),
			})) as unknown as BlogPost['splitSections'],
			listSections: asArray<Record<string, unknown>>(v.listSections).map((s) => ({
				...(s as object),
				afterSectionIndex: Math.max(0, Number(s.afterSectionIndex) - 1),
			})) as unknown as BlogPost['listSections'],
		};
	},
	columns: [
		{ label: 'Title', kind: 'strong', value: (p) => p.title },
		{ label: 'Date', value: (p) => p.meta.split(' | ')[0] ?? '' },
		{ label: 'Read time', value: (p) => p.meta.split(' | ')[1] ?? '' },
		{ label: 'Status', kind: 'badge', value: () => 'Published', tone: () => 'published' },
	],
	searchText: (p) => `${p.title} ${p.intro}`,
	publicPath: (p) => p.href,
};

// ---------------------------------------------------------------------------
// Case studies
// ---------------------------------------------------------------------------

const CASE_SECTION: Field[] = [
	text('heading', 'Heading', { required: true }),
	area('body', 'Text', { required: true }),
	area('more', 'More text (shown under the first)', { rows: 3 }),
];

const caseStudies: AdminConfig<CaseStudy> = {
	name: 'case-studies',
	label: 'Case Studies',
	singular: 'case study',
	description: 'Patient case studies shown on the Case Study page. New ones appear first.',
	group: 'website',
	icon: 'file',
	newestFirst: true,
	fields: () => [
		text('title', 'Title', { required: true }),
		imageField(),
		{ key: 'sections', label: 'Sections', type: 'repeater', itemLabel: 'Section', min: 1, fields: CASE_SECTION },
		{
			key: 'plan',
			label: 'Treatment plan',
			type: 'group',
			fields: [text('heading', 'Heading', { required: true }), text('lead', 'Lead-in sentence'), lines('items', 'Plan items'), imageField()],
		},
		{ key: 'closing', label: 'Closing sections', type: 'repeater', itemLabel: 'Section', fields: CASE_SECTION },
	],
	toForm: (study) => ({ title: study.title, image: study.image, sections: study.sections, plan: study.plan, closing: study.closing }),
	fromForm: (v, existing, all) => {
		const title = asString(v.title);
		const slug = ensureSlug(title, existing, all);
		return {
			id: existing?.id ?? slug,
			slug,
			title,
			href: `/case-study/${slug}`,
			image: v.image as CaseStudy['image'],
			sections: asArray(v.sections),
			plan: v.plan as CaseStudy['plan'],
			closing: asArray(v.closing),
		};
	},
	columns: [
		{ label: 'Title', kind: 'strong', value: (s) => s.title },
		{ label: 'Sections', value: (s) => String(s.sections.length) },
		{ label: 'Status', kind: 'badge', value: () => 'Published', tone: () => 'published' },
	],
	searchText: (s) => s.title,
	publicPath: (s) => s.href,
};

// ---------------------------------------------------------------------------
// Services (detail pages) and the featured list on the home page
// ---------------------------------------------------------------------------

const services: AdminConfig<ServicesPageCard> = {
	name: 'services',
	label: 'Services',
	singular: 'service',
	description: 'Services listed on the Services page, each with its own detail page.',
	group: 'website',
	icon: 'stethoscope',
	fields: () => [
		text('title', 'Service name', { required: true }),
		imageField(),
		{ key: 'paragraphs', label: 'Introduction paragraphs', type: 'paragraphs', required: true, hint: 'Separate paragraphs with a blank line.' },
		{ ...lines('includes', 'What this service includes'), required: true },
		{
			key: 'audience',
			label: 'Who this service is for',
			type: 'group',
			fields: [lines('items', 'List items'), imageField()],
		},
		area('approach', 'Consultation approach', { required: true }),
		area('approachMore', 'Consultation approach (second paragraph)', { rows: 3 }),
		{
			key: 'whyChoose',
			label: 'Why choose this service',
			type: 'group',
			fields: [text('heading', 'Heading', { required: true }), lines('items', 'List items'), imageField()],
		},
	],
	toForm: (s) => ({
		title: s.title,
		image: s.image,
		paragraphs: s.paragraphs,
		includes: s.includes,
		audience: s.audience,
		approach: s.approach,
		approachMore: s.approachMore,
		whyChoose: s.whyChoose,
	}),
	fromForm: (v, existing, all) => {
		const title = asString(v.title);
		const slug = ensureSlug(title, existing, all);
		return {
			id: existing?.id ?? slug,
			slug,
			title,
			href: `/services/${slug}`,
			image: v.image as ServicesPageCard['image'],
			paragraphs: asArray(v.paragraphs),
			includes: asArray(v.includes),
			audience: v.audience as ServicesPageCard['audience'],
			approach: asString(v.approach),
			approachMore: asString(v.approachMore),
			whyChoose: v.whyChoose as ServicesPageCard['whyChoose'],
		};
	},
	columns: [
		{ label: 'Service', kind: 'thumb', value: (s) => s.image.src },
		{ label: 'Name', kind: 'strong', value: (s) => s.title },
		{ label: 'Includes', value: (s) => `${s.includes.length} items` },
		{ label: 'Status', kind: 'badge', value: () => 'Published', tone: () => 'published' },
	],
	searchText: (s) => s.title,
	publicPath: (s) => s.href,
};

const featuredServices: AdminConfig<FeaturedService> = {
	name: 'featured-services',
	label: 'Home Services',
	singular: 'home service',
	description: 'The service cards in the carousel on the home page. They also fill the booking form dropdown.',
	group: 'website',
	icon: 'stethoscope',
	fields: () => [
		text('title', 'Title', { required: true, hint: 'Also shown in the booking form dropdown.' }),
		imageField(),
	],
	toForm: (s) => ({ title: s.title, image: s.image }),
	fromForm: (v, existing, all, related) => {
		const title = asString(v.title);
		return {
			id: existing?.id ?? uniqueSlug(slugify(title), all.map((s) => s.id)),
			title,
			href: homeServiceHref(title, existing, related),
			image: v.image as FeaturedService['image'],
		};
	},
	columns: [
		{ label: 'Card', kind: 'thumb', value: (s) => s.image.src },
		{ label: 'Title', kind: 'strong', value: (s) => s.title },
	],
	searchText: (s) => s.title,
	publicPath: (s) => s.href,
};

// ---------------------------------------------------------------------------
// Expertise
// ---------------------------------------------------------------------------

const expertise: AdminConfig<ExpertiseCard> = {
	name: 'expertise',
	label: 'Expertise',
	singular: 'area of expertise',
	description: 'Areas of Expertise shown on the home page and on their own pages.',
	group: 'website',
	icon: 'star',
	fields: () => [
		text('title', 'Title', { required: true }),
		imageField(),
		area('intro', 'Introduction', { required: true }),
		{ key: 'sections', label: 'Text sections', type: 'repeater', itemLabel: 'Section', min: 1, fields: SECTION_FIELDS },
		{ key: 'splits', label: 'Image + list sections', type: 'repeater', itemLabel: 'Image section', fields: SPLIT_FIELDS },
		{
			key: 'note',
			label: 'Closing note (optional)',
			type: 'group',
			fields: [text('heading', 'Heading'), area('body', 'Text', { rows: 3 })],
		},
	],
	toForm: (e) => ({
		title: e.title,
		image: e.image,
		intro: e.intro,
		sections: e.sections,
		splits: e.splits,
		note: e.note ?? { heading: '', body: '' },
	}),
	fromForm: (v, existing, all) => {
		const title = asString(v.title);
		const slug = ensureSlug(title, existing, all);
		const note = v.note as { heading: string; body: string };
		return {
			id: existing?.id ?? slug,
			slug,
			title,
			href: `/areas-of-expertise/${slug}`,
			image: v.image as ExpertiseCard['image'],
			intro: asString(v.intro),
			sections: asArray(v.sections),
			splits: asArray(v.splits),
			note: note.heading || note.body ? note : undefined,
		};
	},
	columns: [
		{ label: 'Area', kind: 'thumb', value: (e) => e.image.src },
		{ label: 'Title', kind: 'strong', value: (e) => e.title },
		{ label: 'Sections', value: (e) => String(e.sections.length + e.splits.length) },
		{ label: 'Status', kind: 'badge', value: () => 'Published', tone: () => 'published' },
	],
	searchText: (e) => `${e.title} ${e.intro}`,
	publicPath: (e) => e.href,
};

// ---------------------------------------------------------------------------
// Fees, reviews, FAQ
// ---------------------------------------------------------------------------

const fees: AdminConfig<FeePlan> = {
	name: 'fees',
	label: 'Fees',
	singular: 'fee plan',
	description: 'Consultation plans and prices shown on the home page.',
	group: 'website',
	icon: 'stethoscope',
	fields: () => [
		text('name', 'Plan name', { required: true }),
		text('price', 'Price', { required: true, placeholder: '$70', hint: 'Include the currency sign, for example $70.' }),
		text('period', 'Per', { required: true, placeholder: '/visit' }),
		{ key: 'featured', label: 'Highlight this plan', type: 'boolean', hint: 'Only one plan can be highlighted.' },
		text('includesLabel', 'List heading', { placeholder: "What's included:" }),
		{ ...lines('features', 'What is included (the + list on the card)', 'One item per line. Each line becomes one + item on this plan card on the home page.'), required: true },
		{
			key: 'cta',
			label: 'Button',
			type: 'group',
			// The button always opens the booking form, so the doctor only writes its text; the link is kept automatically.
			fields: [text('label', 'Button text', { required: true, placeholder: 'Book Appointment' })],
		},
	],
	toForm: (p) => ({ name: p.name, price: p.price, period: p.period, featured: p.featured, includesLabel: p.includesLabel, features: p.features, cta: { label: p.cta.label } }),
	fromForm: (v, existing, all) => {
		const name = asString(v.name);
		return {
			id: existing?.id ?? uniqueSlug(slugify(name), all.map((p) => p.id)),
			name,
			price: asString(v.price),
			period: asString(v.period),
			featured: v.featured === true,
			includesLabel: asString(v.includesLabel) || "What's included:",
			features: asArray(v.features),
			cta: { label: asString((v.cta as { label?: unknown } | undefined)?.label), href: existing?.cta.href || '/book-appointment' },
		};
	},
	afterSave: (items, saved) => (saved.featured ? items.map((p) => (p.id === saved.id ? p : { ...p, featured: false })) : items),
	columns: [
		{ label: 'Plan', kind: 'strong', value: (p) => p.name },
		{ label: 'Price', value: (p) => `${p.price}${p.period}` },
		{ label: 'What is included', value: (p) => p.features.join(', ') },
		{ label: 'Highlight', kind: 'badge', value: (p) => (p.featured ? 'Featured' : '-'), tone: (p) => (p.featured ? 'confirmed' : 'cancelled') },
	],
	searchText: (p) => `${p.name} ${p.price}`,
};

const reviews: AdminConfig<PatientReview> = {
	name: 'reviews',
	label: 'Reviews',
	singular: 'review',
	description: 'Patient reviews shown in the home page carousel.',
	group: 'website',
	icon: 'star',
	newestFirst: true,
	fields: () => [
		area('quote', 'Review', { required: true, rows: 4 }),
		text('name', 'Patient name', { required: true, placeholder: 'Michael R.' }),
		text('role', 'Label', { placeholder: 'Patient' }),
		{ key: 'rating', label: 'Rating (1 to 5)', type: 'number', required: true, min: 1, max: 5, step: 0.1 },
	],
	toForm: (r) => ({ quote: r.quote, name: r.name, role: r.role, rating: Number.parseFloat(r.rating) }),
	fromForm: (v, existing, all) => {
		const name = asString(v.name);
		return {
			id: existing?.id ?? uniqueSlug(slugify(name), all.map((r) => r.id)),
			quote: asString(v.quote),
			name,
			role: asString(v.role) || 'Patient',
			rating: Number(v.rating).toFixed(1),
		};
	},
	columns: [
		{ label: 'Patient', kind: 'strong', value: (r) => r.name },
		{ label: 'Review', value: (r) => (r.quote.length > 90 ? `${r.quote.slice(0, 90)}...` : r.quote) },
		{ label: 'Rating', value: (r) => r.rating },
	],
	searchText: (r) => `${r.name} ${r.quote}`,
};

const faq: AdminConfig<FaqItem> = {
	name: 'faq',
	label: 'FAQ',
	singular: 'question',
	description: 'Questions and answers. The first four also appear on the home page.',
	group: 'website',
	icon: 'mail',
	fields: () => [text('question', 'Question', { required: true }), area('answer', 'Answer', { required: true })],
	toForm: (f) => ({ question: f.question, answer: f.answer }),
	fromForm: (v, existing, all) => {
		const question = asString(v.question);
		return {
			id: existing?.id ?? uniqueSlug(slugify(question).slice(0, 48), all.map((f) => f.id)),
			question,
			answer: asString(v.answer),
		};
	},
	columns: [
		{ label: 'Question', kind: 'strong', value: (f) => f.question },
		{ label: 'Answer', value: (f) => (f.answer.length > 100 ? `${f.answer.slice(0, 100)}...` : f.answer) },
	],
	searchText: (f) => `${f.question} ${f.answer}`,
	publicPath: () => '/faq',
};

// ---------------------------------------------------------------------------
// Appointments and patients (private)
// ---------------------------------------------------------------------------

const APPOINTMENT_STATUS_OPTIONS = [
	{ value: 'pending', label: 'Pending' },
	{ value: 'confirmed', label: 'Confirmed' },
	{ value: 'completed', label: 'Completed' },
	{ value: 'cancelled', label: 'Cancelled' },
] as const;

export function formatTime(time: string): string {
	const match = /^(\d{2}):(\d{2})$/.exec(time);
	if (!match) return time || 'To be set';
	const hour = Number(match[1]);
	return `${hour % 12 || 12}:${match[2]} ${hour >= 12 ? 'PM' : 'AM'}`;
}

export function formatDate(iso: string): string {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
	if (!match) return iso || '-';
	return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(
		new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))),
	);
}

const newId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

const appointments: AdminConfig<Appointment> = {
	name: 'appointments',
	label: 'Appointments',
	singular: 'appointment',
	description: 'Booking requests from the website and appointments you add yourself.',
	group: 'clinic',
	icon: 'calendar',
	newestFirst: true,
	randomIdPrefix: 'apt',
	fields: (ctx) => [
		text('patient', 'Patient name', { required: true }),
		{ key: 'phone', label: 'Phone', type: 'text', placeholder: '+1 415 555 0142' },
		{ key: 'email', label: 'Email', type: 'email' },
		{
			key: 'service',
			label: 'Service',
			type: 'select',
			required: true,
			options: ctx.services.map((s) => ({ value: s, label: s })),
		},
		{ key: 'date', label: 'Date', type: 'date', required: true },
		{ key: 'time', label: 'Time', type: 'time', hint: 'Leave empty until you confirm a time.' },
		{ key: 'status', label: 'Status', type: 'select', required: true, options: APPOINTMENT_STATUS_OPTIONS },
		area('note', 'Notes', { rows: 3 }),
	],
	toForm: (a) => ({ patient: a.patient, phone: a.phone, email: a.email, service: a.service, date: a.date, time: a.time, status: a.status, note: a.note }),
	fromForm: (v, existing) => ({
		id: existing?.id ?? newId('apt'),
		patient: asString(v.patient),
		service: asString(v.service),
		date: asString(v.date),
		time: asString(v.time),
		status: asString(v.status) as Appointment['status'],
		phone: asString(v.phone),
		email: asString(v.email),
		note: asString(v.note),
		source: existing?.source ?? 'dashboard',
		createdAt: existing?.createdAt ?? new Date().toISOString(),
	}),
	columns: [
		{ label: 'Patient', kind: 'strong', value: (a) => a.patient },
		{ label: 'Service', value: (a) => a.service },
		{ label: 'Date', value: (a) => formatDate(a.date) },
		{ label: 'Time', value: (a) => formatTime(a.time) },
		{ label: 'Status', kind: 'badge', value: (a) => APPOINTMENT_STATUS_OPTIONS.find((o) => o.value === a.status)?.label ?? a.status, tone: (a) => a.status },
	],
	searchText: (a) => `${a.patient} ${a.service} ${a.phone} ${a.email} ${a.note}`,
	filter: { options: APPOINTMENT_STATUS_OPTIONS, of: (a) => a.status },
};

const patients: AdminConfig<Patient> = {
	name: 'patients',
	label: 'Patients',
	singular: 'patient',
	description: 'Patient records, kept private. They are never shown on the website.',
	group: 'clinic',
	icon: 'users',
	newestFirst: true,
	randomIdPrefix: 'pat',
	fields: () => [
		text('name', 'Full name', { required: true }),
		{ key: 'age', label: 'Age', type: 'number', required: true, min: 0, max: 120 },
		{
			key: 'gender',
			label: 'Gender',
			type: 'select',
			options: [
				{ value: 'Female', label: 'Female' },
				{ value: 'Male', label: 'Male' },
				{ value: 'Other', label: 'Other' },
			],
		},
		{ key: 'phone', label: 'Phone', type: 'text' },
		{ key: 'email', label: 'Email', type: 'email' },
		text('condition', 'Main condition'),
		{ key: 'visits', label: 'Number of visits', type: 'number', min: 0, max: 999 },
		{ key: 'lastVisit', label: 'Last visit', type: 'date' },
		area('notes', 'Notes', { rows: 4 }),
	],
	toForm: (p) => ({ ...p }),
	fromForm: (v, existing) => ({
		id: existing?.id ?? newId('pat'),
		name: asString(v.name),
		age: Number(v.age) || 0,
		gender: asString(v.gender) as Patient['gender'],
		phone: asString(v.phone),
		email: asString(v.email),
		condition: asString(v.condition),
		notes: asString(v.notes),
		visits: Number(v.visits) || 0,
		lastVisit: asString(v.lastVisit),
	}),
	columns: [
		{ label: 'Patient', kind: 'strong', value: (p) => p.name },
		{ label: 'Age / Gender', value: (p) => `${p.age} / ${p.gender}` },
		{ label: 'Condition', value: (p) => p.condition || '-' },
		{ label: 'Phone', value: (p) => p.phone || '-' },
		{ label: 'Visits', value: (p) => String(p.visits) },
		{ label: 'Last visit', value: (p) => formatDate(p.lastVisit) },
	],
	searchText: (p) => `${p.name} ${p.phone} ${p.email} ${p.condition}`,
};

// ---------------------------------------------------------------------------
// Clinic settings (one record, not a list)
// ---------------------------------------------------------------------------

const SOCIAL_FIELDS: Field[] = [
	{
		key: 'id',
		label: 'Network',
		type: 'select',
		options: ['x', 'facebook', 'instagram', 'youtube', 'linkedin'].map((id) => ({ value: id, label: id === 'x' ? 'X' : id[0]!.toUpperCase() + id.slice(1) })),
	},
	text('label', 'Label', { required: true }),
	text('href', 'Link', { required: true, placeholder: 'https://instagram.com/yourclinic' }),
];

export const CLINIC_FIELDS: Field[] = [
	{ key: 'email', label: 'Clinic email', type: 'email', required: true },
	text('phone', 'Clinic phone', { required: true }),
	{ ...lines('location', 'Address'), required: true },
	{
		key: 'hours',
		label: 'Contact page hours',
		type: 'repeater',
		itemLabel: 'Row',
		fields: [text('days', 'Days', { required: true, placeholder: 'Monday-Friday' }), text('hours', 'Hours', { required: true, placeholder: '11AM-7PM' })],
	},
	{
		key: 'schedule',
		label: 'Appointment timing table',
		type: 'repeater',
		itemLabel: 'Row',
		fields: [text('week', 'Days', { required: true }), text('place', 'Place', { required: true }), text('timing', 'Timing', { required: true })],
	},
	{ key: 'contactSocials', label: 'Contact page social links', type: 'repeater', itemLabel: 'Link', fields: SOCIAL_FIELDS },
	{ key: 'footerSocials', label: 'Footer social links', type: 'repeater', itemLabel: 'Link', fields: SOCIAL_FIELDS },
];

/** Bangla for the clinic details: the address, the opening hours and the appointment table. */
export const CLINIC_BN_FIELDS: Field[] = [
	lines('location', 'Address', SAME_LINES),
	rows('hours', 'Contact page hours', 'Row', [text('days', 'Days'), text('hours', 'Hours')]),
	rows('schedule', 'Appointment timing table', 'Row', [text('week', 'Days'), text('place', 'Place'), text('timing', 'Timing')]),
];

export function clinicToForm(clinic: ClinicSettings): Values {
	return { ...clinic };
}

export function clinicFromForm(values: Values): ClinicSettings {
	return {
		email: asString(values.email),
		phone: asString(values.phone),
		location: asArray<string>(values.location),
		hours: asArray(values.hours),
		schedule: asArray(values.schedule),
		contactSocials: asArray(values.contactSocials),
		footerSocials: asArray(values.footerSocials),
	};
}

// ---------------------------------------------------------------------------

const withBangla = (config: AdminConfig): AdminConfig => (BANGLA_FORMS[config.name] ? { ...config, bn: BANGLA_FORMS[config.name] } : config);

export const ADMIN_CONFIGS = [
	appointments,
	patients,
	blog,
	caseStudies,
	services,
	featuredServices,
	expertise,
	fees,
	reviews,
	faq,
].map((config) => withBangla(config as unknown as AdminConfig)) as readonly AdminConfig[];

export function getAdminConfig(name: string): AdminConfig | undefined {
	return ADMIN_CONFIGS.find((config) => config.name === name);
}

export function blankForm(config: AdminConfig, ctx: AdminContext): Values {
	const blank = emptyValue(config.fields(ctx));
	if (config.name === 'appointments') return { ...blank, status: 'pending' };
	if (config.name === 'fees') return { ...blank, includesLabel: "What's included:", period: '/visit', cta: { label: 'Book Appointment', href: '/book-appointment' } };
	if (config.name === 'reviews') return { ...blank, role: 'Patient', rating: 5 };
	if (config.name === 'patients') return { ...blank, gender: 'Female' };
	return blank;
}
