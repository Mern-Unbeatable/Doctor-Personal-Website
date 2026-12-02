import type { BlogPost } from '../blog/content';
import type { CaseStudy } from '../case-studies/content';
import type { ExpertiseCard } from '../expertise/content';
import type { FaqItem } from '../faq/content';
import { categoryOf, isActivePlan, type FeePlan } from '../fees/content';
import type { Chamber } from '../chambers/content';
import { ONLINE_PLACE_ID, serialOf, slotProblem, slotProblemText, type BookablePlace } from '../booking/serial';
import { CHARGE_TYPE_OPTIONS, CURRENCY_SIGN, NO_CHARGE, chargeFor, chargeNumber, chargeProblems, describeRule, hospitalNameOf, isChargeType, netOf, ruleOf, takaPrice, type ChargeRule, type HospitalInfo } from '../finance/charge';
import { WEEKDAY_KEYS, scheduleFromForm, scheduleToForm, validateSchedule } from '../chambers/schedule';
import { WHY_CHOOSE_ICONS } from '../about/page';
import type { PatientReview } from '../reviews/content';
import type { ServicesPageCard } from '../services-page/content';
import { parseYoutubeId, youtubeThumbnailUrl, type VideoItem } from '../videos/content';
import { onlineOf, visitTypeOf, type Appointment, type ClinicSettings, type IncomeEntry, type PaymentEntry, type Patient } from '../store/collections';
import { CLINIC_TIME_ZONE } from './content';
import { emptyValue, slugify, uniqueSlug, type Field, type TextField, type Values } from './schema';
import { plainText } from '../rich-text/text';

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
	/** The places income is kept for (the chambers and the online clinic). */
	sources?: readonly { id: string; name: string }[];
	/** The hospitals a payment can be recorded for, with their charge rule. */
	hospitals?: readonly HospitalInfo[];
	/** Who is saving the record (a compounder or the doctor). */
	recordedBy?: { id: string; name: string };
	/** The chambers and the online clinic with their hours, for an appointment's time. */
	places?: readonly BookablePlace[];
}

export interface AdminContext {
	/** Service names for the appointment dropdown. */
	services: readonly string[];
	/** The chambers and the online clinic, for the income form. */
	sources?: readonly { id: string; name: string }[];
	/** The hospitals the person saving may record payments for: all of them for the doctor, the assigned one for a compounder. */
	hospitals?: readonly HospitalInfo[];
	/** The chambers and the online clinic with their hours, for an appointment's chamber and time. */
	places?: readonly BookablePlace[];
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
	/** `related` holds other collections a record may need (for example the chambers an income entry belongs to). */
	fromForm: (values: Values, existing: T | undefined, all: readonly T[], related?: AdminRelated) => T;
	columns: Column<T>[];
	searchText: (item: T) => string;
	/** Path on the public website for "View on site". */
	publicPath?: (item: T) => string;
	/** Status tabs above the list. */
	filter?: { options: readonly { value: string; label: string }[]; of: (item: T) => string };
	/** Arrows on each row put the records in order. `groupOf` keeps a record among its own kind (offline plans stay with offline plans). */
	reorder?: { groupOf: (item: T) => string };
	/** Extra checks on the cleaned form values. Returns the problems by field path, for example "schedule.days". */
	validate?: (values: Values, ctx?: AdminContext) => Record<string, string>;
	/**
	 * Checks against the other records, inside the lock that saves, so two saves can never both pass (for example two
	 * patients given the same appointment time). Returns the problems by field.
	 */
	check?: (values: Values, existing: T | undefined, all: readonly T[], related?: AdminRelated) => Record<string, string>;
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

/** A long text written with the small editor (bold, italic, lists, links). */
const mini = (key: string, label: string, extra: TextExtra = {}): Field => area(key, label, { ...extra, rich: 'mini' });
/** An article text written with the full editor (headings, quotes, alignment, pictures as well). */
const full = (key: string, label: string, extra: TextExtra = {}): Field => area(key, label, { rows: 8, ...extra, rich: 'full' });
/**
 * One small editor for two saved fields shown one under the other on the page: the first paragraph is saved in `key`,
 * the rest in `second`. The page stays exactly as it was; the doctor just writes in one box.
 */
const miniPair = (key: string, second: string, label: string, extra: TextExtra = {}): Field =>
	mini(key, label, { rows: 6, hint: 'Press Enter for a new paragraph. The first paragraph is shown first, the others under it.', ...extra, alsoHolds: second });
/**
 * One plain box for two saved fields that the page shows as two lines (a headline in a bold and a light part, a sentence
 * over two lines): the first line is saved in `key`, the second in `second`.
 */
const twoLines = (key: string, second: string, label: string, hint: string, extra: TextExtra = {}): Field =>
	area(key, label, { rows: 2, maxLength: 600, hint, ...extra, alsoHolds: second });
const TITLE_HINT = 'First line: the bold part of the headline. Press Enter for the lighter second part (optional).';
/** Paragraphs written with the small editor: each paragraph (or list) is saved as its own entry, as before. */
const miniParagraphs = (key: string, label: string, extra: { required?: boolean; hint?: string } = {}): Field => ({ key, label, type: 'paragraphs', rich: 'mini', ...extra });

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

const SECTION_FIELDS: Field[] = [text('heading', 'Heading', { required: true }), mini('body', 'Text', { required: true })];
const BLOG_SECTION_FIELDS: Field[] = [text('heading', 'Heading', { required: true }), full('body', 'Text', { required: true })];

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

/** The picture's saved description: kept as it is, not shown in the form (the doctor asked for it to go). */
const altGroup = (): Field => ({
	key: 'image',
	label: 'Image description',
	type: 'group',
	hidden: true,
	fields: [text('alt', 'Description')],
});

/** Rows that follow the English rows one to one, so none can be added or removed here. */
const rows = (key: string, label: string, itemLabel: string, fields: Field[], layout?: 'cards'): Field => ({ key, label, type: 'repeater', itemLabel, fixed: true, fields, ...(layout ? { layout } : {}) });

/** A review's stars: a whole number from 1 to 5 (no decimals). */
const RATING_FIELD: Field = { key: 'rating', label: 'Rating (1 to 5)', type: 'number', required: true, min: 1, max: 5, step: 1 };
/** A saved rating as a whole number (an older 4.8 opens as 5). */
const wholeRating = (rating: string): number => Math.min(5, Math.max(1, Math.round(Number.parseFloat(rating) || 5)));

const SAME_LINES = 'To add or remove an item, use the English tab.';

const BANGLA_FORMS: Record<string, BanglaForm> = {
	blog: {
		fields: [
			twoLines('titleLead', 'titleRest', 'Title', TITLE_HINT),
			text('meta', 'Date', { hint: 'Example: ২৭ জানুয়ারি, ২০২৫' }),
			full('intro', 'Introduction'),
			altGroup(),
			rows('sections', 'Text sections', 'Section', [text('heading', 'Heading'), full('body', 'Text')]),
			rows('splitSections', 'Image + list sections', 'Image section', [text('heading', 'Heading'), text('lead', 'Lead-in sentence'), lines('items', 'List items', SAME_LINES), text('closing', 'Closing sentence'), altGroup()]),
			rows('listSections', 'List sections', 'List section', [text('heading', 'Heading'), text('lead', 'Lead-in sentence'), lines('items', 'List items', SAME_LINES), text('closing', 'Closing sentence')]),
		],
		normalize: (value) => ({ ...value, title: [value.titleLead, value.titleRest].filter((part) => typeof part === 'string' && part !== '').join(' ') }),
	},
	'case-studies': {
		fields: [
			text('title', 'Title'),
			altGroup(),
			rows('sections', 'Sections', 'Section', [text('heading', 'Heading'), miniPair('body', 'more', 'Text')]),
			{ key: 'plan', label: 'Treatment plan', type: 'group', fields: [text('heading', 'Heading'), mini('lead', 'Lead-in sentence', { rows: 2 }), lines('items', 'Plan items', SAME_LINES), altGroup()] },
			rows('closing', 'Closing sections', 'Section', [text('heading', 'Heading'), miniPair('body', 'more', 'Text')]),
		],
	},
	services: {
		fields: [
			text('title', 'Service name'),
			altGroup(),
			miniParagraphs('paragraphs', 'Introduction paragraphs', { hint: 'Press Enter for a new paragraph. Keep the same order as the English.' }),
			lines('includes', 'What this service includes', SAME_LINES),
			{ key: 'audience', label: 'Who this service is for', type: 'group', fields: [lines('items', 'List items', SAME_LINES), altGroup()] },
			miniPair('approach', 'approachMore', 'Consultation approach'),
			{ key: 'whyChoose', label: 'Why choose this service', type: 'group', fields: [text('heading', 'Heading'), lines('items', 'List items', SAME_LINES), altGroup()] },
		],
	},
	chambers: { fields: [text('name', 'Chamber name'), text('address', 'Address')] },
	expertise: {
		fields: [
			text('title', 'Title'),
			altGroup(),
			mini('intro', 'Introduction'),
			rows('sections', 'Text sections', 'Section', [text('heading', 'Heading'), mini('body', 'Text')]),
			rows('splits', 'Image + list sections', 'Image section', [text('heading', 'Heading'), text('lead', 'Lead-in sentence'), lines('items', 'List items', SAME_LINES), text('closing', 'Closing sentence'), altGroup()]),
			{ key: 'note', label: 'Closing note', type: 'group', fields: [text('heading', 'Heading'), mini('body', 'Text')] },
		],
	},
	fees: {
		fields: [
			text('name', 'Plan name'),
			text('description', 'Short description'),
			text('duration', 'Duration'),
			lines('features', 'What is included', SAME_LINES),
			{ key: 'cta', label: 'Button', type: 'group', fields: [text('label', 'Button text')] },
		],
		// The "/visit" after the price and the list heading are fixed text now: a plan keeps its saved Bangla, a new plan gets these.
		normalize: (value) => ({
			...value,
			period: typeof value.period === 'string' && value.period !== '' ? value.period : '/ভিজিট',
			includesLabel: typeof value.includesLabel === 'string' && value.includesLabel !== '' ? value.includesLabel : 'যা যা থাকছে:',
		}),
	},
	reviews: { fields: [area('quote', 'Review'), text('name', 'Patient name'), text('role', 'Label')] },
	faq: { fields: [text('question', 'Question'), mini('answer', 'Answer')] },
	videos: { fields: [text('title', 'Video title'), { key: 'thumbnail', label: 'Picture description', type: 'group', hidden: true, fields: [text('alt', 'Description')] }] },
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
		twoLines('titleLead', 'titleRest', 'Title', TITLE_HINT, { required: true }),
		text('date', 'Date', { required: true, placeholder: 'February 10, 2025' }),
		imageField(),
		full('intro', 'Introduction', { required: true, rows: 4 }),
		{ key: 'sections', label: 'Text sections', type: 'repeater', itemLabel: 'Section', min: 1, fields: BLOG_SECTION_FIELDS },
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
		const [date = ''] = post.meta.split(' | ');
		return {
			titleLead: post.titleLead,
			titleRest: post.titleRest,
			date,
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
			meta: asString(v.date),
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
	miniPair('body', 'more', 'Text', { required: true }),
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
			fields: [text('heading', 'Heading', { required: true }), mini('lead', 'Lead-in sentence', { rows: 2 }), lines('items', 'Plan items'), imageField()],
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
// Services (detail pages). The home page carousel shows the same list.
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
		miniParagraphs('paragraphs', 'Introduction paragraphs', { required: true, hint: 'Press Enter for a new paragraph.' }),
		{ ...lines('includes', 'What this service includes'), required: true },
		{
			key: 'audience',
			label: 'Who this service is for',
			type: 'group',
			fields: [lines('items', 'List items'), imageField()],
		},
		miniPair('approach', 'approachMore', 'Consultation approach', { required: true }),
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

// ---------------------------------------------------------------------------
// Chambers (places for in-person visits) and their weekly hours
// ---------------------------------------------------------------------------

const capitalize = (word: string) => word[0]!.toUpperCase() + word.slice(1);

/** The weekly hours as the dashboard asks for them: seven day switches, and the opening and closing time. */
const SCHEDULE_FIELDS: Field[] = [
	{ key: 'days', label: 'Open on', type: 'group', fields: WEEKDAY_KEYS.map((day) => ({ key: day, label: capitalize(day), type: 'boolean' as const })) },
	{ key: 'from', label: 'Opens at', type: 'time', required: true },
	{ key: 'to', label: 'Closes at', type: 'time', required: true },
];

/** The problems of a schedule, named by the path of the field inside the form. */
function scheduleProblems(prefix: string, form: unknown): Record<string, string> {
	const problems = validateSchedule(scheduleFromForm((form ?? {}) as Values));
	return Object.fromEntries(Object.entries(problems).map(([field, message]) => [`${prefix}.${field}`, message]));
}

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The uploaded photo of a form, or undefined when none was chosen. */
const photoOf = (value: unknown): Chamber['image'] => {
	const image = (typeof value === 'object' && value !== null ? value : {}) as Values;
	const src = asString(image.src);
	return src ? { src, alt: asString(image.alt), width: Number(image.width) || 0, height: Number(image.height) || 0 } : undefined;
};

/** The hospital charge fields of the chamber form, kept as the chamber stores them (no amount when there is no charge). */
function chargeFromForm(v: Values): Pick<Chamber, 'chargeType' | 'hospitalCharge'> | Record<string, never> {
	const type = asString(v.chargeType);
	if (!isChargeType(type) || type === 'none') return {};
	const value = chargeNumber(asString(v.hospitalCharge));
	return Number.isFinite(value) ? { chargeType: type, hospitalCharge: String(value) } : {};
}

const chambers: AdminConfig<Chamber> = {
	name: 'chambers',
	label: 'Chambers',
	singular: 'chamber',
	description: 'Where patients are seen in person: address, fee and weekly hours. They fill the booking form and the fees on the home page.',
	group: 'website',
	icon: 'grid',
	fields: () => [
		text('name', 'Chamber name', { required: true }),
		text('address', 'Address', { required: true }),
		text('offlineFee', 'Offline consultation fee', { required: true, placeholder: '৳800', hint: 'In taka, for example ৳800. A dollar sign is changed to ৳.' }),
		{ key: 'chargeType', label: 'Hospital charge', type: 'select', options: CHARGE_TYPE_OPTIONS.map(({ value, label }) => ({ value: value === 'none' ? '' : value, label })), hint: 'What the hospital takes from each payment a compounder records. It is taken off automatically and never shown on the website.' },
		text('hospitalCharge', 'Hospital charge amount', { placeholder: '200', hint: 'Fixed amount: the money for each patient, for example 200. Percentage: a number from 0 to 100, for example 20. Not used when there is no charge.' }),
		{ key: 'schedule', label: 'Weekly hours', type: 'group', fields: SCHEDULE_FIELDS },
		{ ...imageField('image', 'Photo of the chamber', false), hint: 'Optional. Shown on the chamber card on the About and booking pages.' },
	],
	toForm: (c) => ({ name: c.name, address: c.address, offlineFee: c.offlineFee, chargeType: c.chargeType && c.chargeType !== 'none' ? c.chargeType : '', hospitalCharge: c.hospitalCharge ?? '', schedule: scheduleToForm(c.schedule), image: c.image ?? { src: '', alt: '', width: 0, height: 0 } }),
	fromForm: (v, existing, all) => {
		const name = asString(v.name);
		return {
			id: existing?.id ?? uniqueSlug(slugify(name), all.map((c) => c.id)),
			name,
			address: asString(v.address),
			offlineFee: takaPrice(asString(v.offlineFee)),
			schedule: scheduleFromForm((v.schedule ?? {}) as Values),
			...(photoOf(v.image) ? { image: photoOf(v.image) } : {}),
			...chargeFromForm(v),
		};
	},
	validate: (v) => ({ ...scheduleProblems('schedule', v.schedule), ...chargeProblems(v.chargeType, v.hospitalCharge) }),
	reorder: { groupOf: () => 'all' },
	columns: [
		{ label: 'Chamber', kind: 'strong', value: (c) => c.name },
		{ label: 'Address', value: (c) => c.address },
		{ label: 'Hospital charge', value: (c) => describeRule(ruleOf(c), CURRENCY_SIGN) },
		{ label: 'Fee', value: (c) => c.offlineFee },
		{ label: 'Open on', value: (c) => c.schedule.days.map((day) => SHORT_DAYS[day]).join(', ') },
	],
	searchText: (c) => `${c.name} ${c.address}`,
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
		mini('intro', 'Introduction', { required: true }),
		{ key: 'sections', label: 'Text sections', type: 'repeater', itemLabel: 'Section', min: 1, fields: SECTION_FIELDS },
		{ key: 'splits', label: 'Image + list sections', type: 'repeater', itemLabel: 'Image section', fields: SPLIT_FIELDS },
		{
			key: 'note',
			label: 'Closing note (optional)',
			type: 'group',
			fields: [text('heading', 'Heading'), mini('body', 'Text', { rows: 3 })],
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
	description: 'Offline and online packages with their prices, shown on the home page.',
	group: 'website',
	icon: 'stethoscope',
	fields: () => [
		text('name', 'Plan name', { required: true }),
		{
			key: 'category',
			label: 'Type',
			type: 'select',
			required: true,
			options: [
				{ value: 'offline', label: 'Offline (at the chamber)' },
				{ value: 'online', label: 'Online (video)' },
			],
		},
		text('price', 'Price', { required: true, placeholder: '৳800', hint: 'In taka, for example ৳800. A dollar sign is changed to ৳.' }),
		text('description', 'Short description', { placeholder: 'One line under the plan name (optional)' }),
		text('duration', 'Duration', { placeholder: 'For example 30 minutes (optional)' }),
		{ key: 'featured', label: 'Highlight this plan', type: 'boolean', hint: 'One plan can be highlighted in each type.' },
		{ key: 'active', label: 'Show on the website', type: 'boolean', hint: 'Turn off to hide this plan without deleting it.' },
		{ ...lines('features', 'What is included (the + list on the card)', 'One item per line. Each line becomes one + item on this plan card on the home page.'), required: true },
		{
			key: 'cta',
			label: 'Button',
			type: 'group',
			// The button always opens the booking form, so the doctor only writes its text; the link is kept automatically.
			fields: [text('label', 'Button text', { required: true, placeholder: 'Book Appointment' })],
		},
	],
	toForm: (p) => ({
		name: p.name,
		category: categoryOf(p),
		price: p.price,
		description: p.description ?? '',
		duration: p.duration ?? '',
		featured: p.featured,
		active: isActivePlan(p),
		features: p.features,
		cta: { label: p.cta.label },
	}),
	fromForm: (v, existing, all) => {
		const name = asString(v.name);
		return {
			id: existing?.id ?? uniqueSlug(slugify(name), all.map((p) => p.id)),
			category: v.category === 'online' ? 'online' : 'offline',
			name,
			price: takaPrice(asString(v.price)),
			// The "/visit" after the price is no longer a form field: a plan keeps its own, a new one says /visit.
			period: existing?.period ?? '/visit',
			// optional parts are left out when empty, so a plan without them stays exactly as it was
			...(asString(v.description) ? { description: asString(v.description) } : {}),
			...(asString(v.duration) ? { duration: asString(v.duration) } : {}),
			featured: v.featured === true,
			...(v.active === false ? { active: false } : {}),
			// The list heading is fixed text now (not in the form): a plan keeps its own, a new one says What's included:.
			includesLabel: existing?.includesLabel ?? "What's included:",
			features: asArray(v.features),
			cta: { label: asString((v.cta as { label?: unknown } | undefined)?.label), href: existing?.cta.href || '/book-appointment' },
		};
	},
	// one highlighted plan in each type: highlighting an offline plan does not change the online ones
	filter: {
		options: [
			{ value: 'offline', label: 'Offline' },
			{ value: 'online', label: 'Online' },
		],
		of: (p) => categoryOf(p),
	},
	reorder: { groupOf: (p) => categoryOf(p) },
	afterSave: (items, saved) =>
		saved.featured ? items.map((p) => (p.id === saved.id || categoryOf(p) !== categoryOf(saved) ? p : { ...p, featured: false })) : items,
	columns: [
		{ label: 'Plan', kind: 'strong', value: (p) => p.name },
		{ label: 'Type', value: (p) => (categoryOf(p) === 'online' ? 'Online' : 'Offline') },
		{ label: 'Price', value: (p) => `${p.price}${p.period}` },
		{ label: 'What is included', value: (p) => p.features.join(', ') },
		{ label: 'Highlight', kind: 'badge', value: (p) => (p.featured ? 'Featured' : '-'), tone: (p) => (p.featured ? 'confirmed' : 'cancelled') },
	],
	searchText: (p) => `${p.name} ${p.price} ${categoryOf(p)}`,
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
		RATING_FIELD,
	],
	toForm: (r) => ({ quote: r.quote, name: r.name, role: r.role, rating: wholeRating(r.rating) }),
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

/** The picture YouTube itself shows for a video. It is filled in when no picture is uploaded, so the form shows it as empty. */
const YOUTUBE_PICTURE_PREFIX = 'https://i.ytimg.com/';
const YOUTUBE_LINK_PROBLEM = 'Paste a YouTube video link, for example https://www.youtube.com/watch?v=abcdefghijk.';

const videos: AdminConfig<VideoItem> = {
	name: 'videos',
	label: 'Health Videos',
	singular: 'video',
	description: 'The videos under the Blog page. Paste a YouTube link and a title. New videos appear first.',
	group: 'website',
	icon: 'file',
	newestFirst: true,
	fields: () => [
		text('title', 'Video title', { required: true, placeholder: 'Understanding Diabetes: A Simple Guide' }),
		text('url', 'YouTube link', { required: true, placeholder: 'https://www.youtube.com/watch?v=...', hint: 'Paste the video address from YouTube. A normal link, a youtu.be link or a Shorts link all work.' }),
		{ ...imageField('picture', 'Picture', false), hint: 'Optional. Without a picture, the one YouTube shows for the video is used.' },
	],
	toForm: (video) => ({
		title: video.title,
		url: video.url,
		picture: video.thumbnail.src.startsWith(YOUTUBE_PICTURE_PREFIX) ? { src: '', alt: '', width: 0, height: 0 } : { ...video.thumbnail, width: 0, height: 0 },
	}),
	fromForm: (v, existing, all) => {
		const title = asString(v.title);
		const url = asString(v.url).trim();
		const own = photoOf(v.picture);
		const youtubeId = parseYoutubeId(url);
		return {
			id: existing?.id ?? uniqueSlug(slugify(title).slice(0, 48), all.map((item) => item.id)),
			title,
			url,
			thumbnail: own ? { src: own.src, alt: own.alt || title } : { src: youtubeId ? youtubeThumbnailUrl(youtubeId) : '', alt: title },
		};
	},
	validate: (v): Record<string, string> => (parseYoutubeId(asString(v.url).trim()) ? {} : { url: YOUTUBE_LINK_PROBLEM }),
	columns: [
		{ label: 'Video', kind: 'strong', value: (video) => video.title },
		{ label: 'Link', value: (video) => video.url },
		{ label: 'Picture', kind: 'thumb', value: (video) => video.thumbnail.src },
	],
	searchText: (video) => `${video.title} ${video.url}`,
	publicPath: () => '/blog',
};

const faq: AdminConfig<FaqItem> = {
	name: 'faq',
	label: 'FAQ',
	singular: 'question',
	description: 'Questions and answers. The first four also appear on the home page.',
	group: 'website',
	icon: 'mail',
	fields: () => [text('question', 'Question', { required: true }), mini('answer', 'Answer', { required: true })],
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
		{ label: 'Answer', value: (f) => {
			const answer = plainText(f.answer);
			return answer.length > 100 ? `${answer.slice(0, 100)}...` : answer;
		} },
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
		{
			key: 'chamber',
			label: 'Chamber',
			type: 'select',
			options: [{ value: '', label: 'No chamber yet' }, ...(ctx.places ?? []).map((place) => ({ value: place.id, label: place.name }))],
			hint: 'Choose the chamber (or online) to give the patient a serial number. Every appointment is 10 minutes, one after the other, and a time can go to one patient only.',
		},
		{ key: 'time', label: 'Time', type: 'time', hint: 'With a chamber: one of its appointment times, every 10 minutes from opening (for example 10:20). The serial number follows from the time. Without a chamber it can stay empty.' },
		{ key: 'status', label: 'Status', type: 'select', required: true, options: APPOINTMENT_STATUS_OPTIONS },
		area('note', 'Notes', { rows: 3 }),
	],
	toForm: (a) => ({ patient: a.patient, phone: a.phone, email: a.email, service: a.service, date: a.date, chamber: a.chamberId ?? '', time: a.time, status: a.status, note: a.note }),
	fromForm: (v, existing, _all, related) => {
		const chamberId = asString(v.chamber);
		const place = related?.places?.find((item) => item.id === chamberId);
		const serial = place ? serialOf(place.schedule, asString(v.time)) : 0;
		return {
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
			...(place ? { chamberId: place.id } : {}),
			...(serial > 0 ? { serial } : {}),
		};
	},
	check: (v, existing, all, related): Record<string, string> => {
		const chamberId = asString(v.chamber);
		if (!chamberId) return {};
		const place = related?.places?.find((item) => item.id === chamberId);
		if (!place) return { chamber: 'Please choose a chamber from the list.' };
		const time = asString(v.time);
		if (!time) return { time: 'Choose an appointment time for this chamber.' };
		const date = asString(v.date);
		// Every time given on that day in that place stays taken, also when the appointment was cancelled.
		const taken = all.filter((item) => item.chamberId === place.id && item.date === date && item.time && item.id !== existing?.id).map((item) => item.time);
		const problem = slotProblem(place.schedule, date, time, taken);
		if (!problem) return {};
		const owner = problem === 'taken' ? all.find((item) => item.chamberId === place.id && item.date === date && item.time === time) : undefined;
		const text = slotProblemText(problem, place, time) + (owner ? ` It is ${owner.patient}'s.` : '');
		return { [problem === 'closed' ? 'date' : 'time']: text };
	},
	columns: [
		{ label: 'Patient', kind: 'strong', value: (a) => a.patient },
		{ label: 'Service', value: (a) => a.service },
		{ label: 'Date', value: (a) => formatDate(a.date) },
		{ label: 'Serial', value: (a) => (a.serial ? `#${a.serial}` : '') },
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
		{
			key: 'visitType',
			label: 'Consultation type',
			type: 'select',
			options: [
				{ value: 'offline', label: 'Offline (visits the chamber)' },
				{ value: 'online', label: 'Online (video consultation)' },
			],
		},
		{ key: 'visits', label: 'Number of visits', type: 'number', min: 0, max: 999 },
		{ key: 'lastVisit', label: 'Last visit', type: 'date' },
		area('notes', 'Notes', { rows: 4 }),
	],
	toForm: (p) => ({ ...p, visitType: visitTypeOf(p) }),
	fromForm: (v, existing) => ({
		id: existing?.id ?? newId('pat'),
		name: asString(v.name),
		age: Number(v.age) || 0,
		gender: asString(v.gender) as Patient['gender'],
		phone: asString(v.phone),
		email: asString(v.email),
		condition: asString(v.condition),
		visitType: asString(v.visitType) === 'online' ? 'online' : 'offline',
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

const INCOME_NUMBER = /^\d{1,12}(\.\d{1,2})?$/;
const MS_PER_DAY = 86_400_000;

/** Today in the clinic's time zone as YYYY-MM-DD. */
const clinicToday = (now: Date): string => new Intl.DateTimeFormat('en-CA', { timeZone: CLINIC_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

/** The doctor's income book: one entry for the patients one chamber (or the online clinic) saw on one day. */
const income: AdminConfig<IncomeEntry> = {
	name: 'income',
	label: 'Income',
	singular: 'income entry',
	description: 'The money you received, one entry for each chamber and day. The Finance page adds these up.',
	group: 'clinic',
	icon: 'grid',
	newestFirst: true,
	randomIdPrefix: 'inc',
	fields: (ctx) => [
		{ key: 'date', label: 'Date', type: 'date', required: true, hint: 'The day the patients were seen.' },
		{ key: 'source', label: 'Chamber', type: 'select', required: true, options: (ctx.sources ?? []).map((source) => ({ value: source.id, label: source.name })) },
		{ key: 'consultations', label: 'Patients seen', type: 'number', required: true, min: 1, max: 999, hint: 'How many patients you saw there that day.' },
		{ key: 'income', label: 'Money received', type: 'number', required: true, min: 0, max: 99_999_999, step: 0.01, hint: 'The total for that day in taka (৳), as a number only. Example: 4500' },
		area('note', 'Note', { rows: 2, hint: 'Optional. Anything you want to remember about this entry.' }),
	],
	toForm: (entry) => ({ date: entry.date, source: entry.source, consultations: entry.consultations, income: entry.income, note: entry.note }),
	fromForm: (v, existing, _all, related) => {
		const source = asString(v.source);
		return {
			id: existing?.id ?? newId('inc'),
			date: asString(v.date),
			source,
			sourceName: related?.sources?.find((place) => place.id === source)?.name ?? (existing?.source === source ? existing.sourceName : source),
			consultations: Math.round(Number(v.consultations)) || 0,
			income: Math.round(Number(v.income) * 100) / 100 || 0,
			note: asString(v.note),
		};
	},
	validate: (v): Record<string, string> => {
		const problems: Record<string, string> = {};
		if (asString(v.date) > clinicToday(new Date(Date.now() + MS_PER_DAY))) problems.date = 'Choose today or an earlier day.';
		if (!Number(v.income)) problems.income = 'Enter the money you received.';
		else if (!INCOME_NUMBER.test(String(v.income))) problems.income = 'Use at most two digits after the point.';
		return problems;
	},
	columns: [
		{ label: 'Date', kind: 'strong', value: (entry) => formatDate(entry.date) },
		{ label: 'Chamber', value: (entry) => entry.sourceName || entry.source },
		{ label: 'Patients', value: (entry) => String(entry.consultations) },
		{ label: 'Income', value: (entry) => entry.income.toLocaleString('en-US') },
	],
	searchText: (entry) => `${entry.date} ${entry.sourceName} ${entry.note}`,
};

// ---------------------------------------------------------------------------
// Patient collections: the payments a compounder collects, for the hospital the doctor assigned
// ---------------------------------------------------------------------------

const PHONE_TEXT = /^\+?[\d\s-]{6,20}$/;
const round2 = (value: number): number => Math.round(value * 100) / 100;
const money = (value: number): string => value.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 });

/** The hospital charge in words for the amount field: of the one hospital a compounder has, or in general for the doctor. */
function chargeHint(hospitals: readonly HospitalInfo[]): string {
	const only = hospitals.length === 1 ? hospitals[0]! : undefined;
	const rule = only ? `Hospital charge for ${only.name}: ${describeRule(only.rule, only.currency)}. ` : '';
	return `${rule}It is taken off automatically; the rest is the net amount shown on the Finance page.`;
}

const payments: AdminConfig<PaymentEntry> = {
	name: 'payments',
	label: 'Collections',
	singular: 'collection',
	description: 'The money collected from patients. The hospital charge is taken off automatically and every collection goes to the Finance page.',
	group: 'clinic',
	icon: 'grid',
	newestFirst: true,
	randomIdPrefix: 'pay',
	fields: (ctx) => [
		{ key: 'date', label: 'Date', type: 'date', required: true, hint: 'The day the patient paid.' },
		{
			key: 'source',
			label: 'Chamber',
			type: 'select',
			required: true,
			options: (ctx.hospitals ?? []).map((hospital) => ({ value: hospital.id, label: hospital.name })),
			// A compounder has one chamber, the one the doctor assigned: it is filled in and cannot be changed.
			...((ctx.hospitals ?? []).length === 1 ? { locked: true, hint: 'Given by the doctor. You record collections for this chamber only.' } : { hint: 'Where the patient paid.' }),
		},
		text('patientName', 'Patient name', { required: true }),
		text('patientPhone', 'Patient phone', { placeholder: '+8801712345678', hint: 'Optional.' }),
		{ key: 'amount', label: 'Amount collected', type: 'number', required: true, min: 0.01, max: 99_999_999, step: 0.01, hint: chargeHint(ctx.hospitals ?? []) },
		area('note', 'Note', { rows: 2, hint: 'Optional. Anything you want to remember about this payment.' }),
	],
	toForm: (entry) => ({ date: entry.date, source: entry.source, patientName: entry.patientName, patientPhone: entry.patientPhone, amount: entry.amount, note: entry.note }),
	fromForm: (v, existing, _all, related) => {
		const source = asString(v.source);
		const chamber = related?.hospitals?.find((hospital) => hospital.id === source);
		// A payment keeps the rule it was saved with, unless the doctor moves it to another hospital.
		const sameHospital = existing !== undefined && existing.source === source;
		const rule: ChargeRule = sameHospital ? { type: existing.chargeType, value: existing.chargeValue } : (chamber?.rule ?? NO_CHARGE);
		const amount = round2(Number(v.amount));
		const charge = chargeFor(rule, amount);
		return {
			id: existing?.id ?? newId('pay'),
			date: asString(v.date),
			source,
			hospital: sameHospital ? existing.hospital : (chamber?.name ?? source),
			patientName: asString(v.patientName).trim(),
			patientPhone: asString(v.patientPhone).trim(),
			amount,
			chargeType: rule.type,
			chargeValue: rule.value,
			charge,
			net: netOf(amount, charge),
			compounderId: existing?.compounderId ?? related?.recordedBy?.id ?? 'admin',
			compounderName: existing?.compounderName ?? related?.recordedBy?.name ?? 'Doctor',
			note: asString(v.note).trim(),
			createdAt: existing?.createdAt ?? Date.now(),
		};
	},
	validate: (v, ctx): Record<string, string> => {
		const problems: Record<string, string> = {};
		if (asString(v.date) > clinicToday(new Date(Date.now() + MS_PER_DAY))) problems.date = 'Choose today or an earlier day.';
		const phone = asString(v.patientPhone).trim();
		if (phone && !PHONE_TEXT.test(phone)) problems.patientPhone = 'This phone number does not look right.';
		if (!INCOME_NUMBER.test(String(v.amount))) problems.amount = 'Use at most two digits after the point.';
		else {
			const hospital = (ctx?.hospitals ?? []).find((item) => item.id === asString(v.source));
			const charge = hospital ? chargeFor(hospital.rule, Number(v.amount)) : 0;
			if (hospital && Number(v.amount) < charge) problems.amount = `The hospital charge is ${hospital.currency}${money(charge)}, so the amount collected cannot be less than that.`;
		}
		return problems;
	},
	columns: [
		{ label: 'Date', kind: 'strong', value: (entry) => formatDate(entry.date) },
		{ label: 'Chamber', value: (entry) => entry.hospital },
		{ label: 'Patient', value: (entry) => entry.patientName },
		{ label: 'Collected', value: (entry) => money(entry.amount) },
		{ label: 'Hospital charge', value: (entry) => money(entry.charge) },
		{ label: 'Net', value: (entry) => money(entry.net) },
		{ label: 'Recorded by', value: (entry) => entry.compounderName },
	],
	searchText: (entry) => `${entry.date} ${entry.hospital} ${entry.patientName} ${entry.patientPhone} ${entry.compounderName} ${entry.note}`,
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
	{
		key: 'online',
		label: 'Online video consultation',
		type: 'group',
		fields: [text('fee', 'Online consultation fee', { required: true, placeholder: '৳600', hint: 'In taka, for example ৳600. A dollar sign is changed to ৳.' }), ...SCHEDULE_FIELDS],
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

const PICTURE_HINT = 'The picture shown beside the text.';

const picture = (): Field => ({ ...imageField('image', 'Picture'), hint: PICTURE_HINT });

/** The About page, one group per section, in the order they appear on the page. */
export const ABOUT_FIELDS: Field[] = [
	{
		key: 'hero',
		label: 'Top of the page',
		type: 'group',
		fields: [text('title', 'Page title', { required: true }), miniPair('intro', 'introMore', 'Introduction', { required: true }), picture()],
	},
	{
		key: 'education',
		label: 'Education and credentials',
		type: 'group',
		fields: [text('heading', 'Heading', { required: true }), mini('intro', 'Introduction', { required: true }), lines('items', 'List of qualifications'), picture()],
	},
	{
		key: 'expertise',
		label: 'Areas of expertise',
		type: 'group',
		fields: [text('heading', 'Heading', { required: true }), mini('intro', 'Introduction', { required: true }), lines('items', 'List of areas'), picture()],
	},
	{
		key: 'whyChoose',
		label: 'Why choose me',
		type: 'group',
		fields: [
			text('heading', 'Heading', { required: true }),
			{
				key: 'features',
				label: 'Cards',
				type: 'repeater',
				itemLabel: 'Card',
				layout: 'cards',
				min: 1,
				fields: [
					{ key: 'icon', label: 'Icon', type: 'select', options: WHY_CHOOSE_ICONS, picker: 'icon' },
					text('title', 'Title', { required: true }),
					mini('body', 'Text', { required: true, rows: 3 }),
				],
			},
		],
	},
	{
		key: 'approach',
		label: 'Treatment approach',
		type: 'group',
		fields: [text('heading', 'Heading', { required: true }), miniParagraphs('paragraphs', 'Paragraphs', { hint: 'Press Enter for a new paragraph.', required: true })],
	},
	{
		key: 'chambers',
		label: 'Where I see patients',
		type: 'group',
		fields: [
			text('heading', 'Heading', { required: true }),
			mini('intro', 'Introduction', { hint: 'The places, days, times and fees under it come from the Chambers page and the Settings page, so they are always up to date.' }),
			text('onlineTitle', 'Online card: title', { required: true }),
			text('onlineHint', 'Online card: second line', { hint: 'Shown where a chamber shows its address.' }),
			{ ...imageField('onlineImage', 'Online card: picture', false), hint: 'Optional picture on the online card.' },
		],
	},
];

/** Bangla for every text on the About page. The pictures, icons and the number of items follow the English tab. */
export const ABOUT_BN_FIELDS: Field[] = [
	{ key: 'hero', label: 'Top of the page', type: 'group', fields: [text('title', 'Page title'), miniPair('intro', 'introMore', 'Introduction'), altGroup()] },
	{ key: 'education', label: 'Education and credentials', type: 'group', fields: [text('heading', 'Heading'), mini('intro', 'Introduction'), lines('items', 'List of qualifications', SAME_LINES), altGroup()] },
	{ key: 'expertise', label: 'Areas of expertise', type: 'group', fields: [text('heading', 'Heading'), mini('intro', 'Introduction'), lines('items', 'List of areas', SAME_LINES), altGroup()] },
	{
		key: 'whyChoose',
		label: 'Why choose me',
		type: 'group',
		fields: [text('heading', 'Heading'), rows('features', 'Cards', 'Card', [text('title', 'Title'), mini('body', 'Text', { rows: 3 })], 'cards')],
	},
	{ key: 'approach', label: 'Treatment approach', type: 'group', fields: [text('heading', 'Heading'), miniParagraphs('paragraphs', 'Paragraphs', { hint: SAME_LINES })] },
	{ key: 'chambers', label: 'Where I see patients', type: 'group', fields: [text('heading', 'Heading'), mini('intro', 'Introduction'), text('onlineTitle', 'Online card: title'), text('onlineHint', 'Online card: second line')] },
];

export function clinicToForm(clinic: ClinicSettings): Values {
	const { fee, ...schedule } = onlineOf(clinic);
	return { ...clinic, online: { fee, ...scheduleToForm(schedule) } };
}

/** What is wrong with the clinic form besides its single fields (the online hours). */
export function clinicProblems(values: Values): Record<string, string> {
	return scheduleProblems('online', values.online);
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
		online: { fee: takaPrice(asString((values.online as Values | undefined)?.fee)), ...scheduleFromForm(((values.online as Values | undefined) ?? {}) as Values) },
	};
}

// ---------------------------------------------------------------------------

/**
 * What the Bangla tab shows besides the text to translate: only a number (a rating, a count), because it is written in
 * Bangla digits there (৪). Everything else that is the same in both languages (a picture, a YouTube link, a price, a
 * yes/no, a choice, a date or a time) is filled in once, in the English tab, and the Bangla tab does not ask for it again.
 */
const isLanguageFree = (field: Field): boolean =>
	field.type === 'number' || (field.type === 'group' && field.fields.length > 0 && field.fields.every(isLanguageFree));
const shareField = (field: Field): Field =>
	field.type === 'group'
		? { ...field, shared: true, required: false, fields: field.fields.map(shareField) }
		: ({ ...field, shared: true, required: false, ...(field.type === 'number' ? { digits: 'bn' } : {}) } as Field);

/**
 * The Bangla form with the English numbers added in their English place, marked shared: the number is the record's own
 * and is shown in Bangla digits. Nothing else is repeated: the Bangla tab has only what needs translating, in the same
 * order as the English tab.
 */
export function withSharedFields(english: readonly Field[], bangla: readonly Field[]): Field[] {
	const out = [...bangla];
	let after = -1;
	for (const field of english) {
		const at = out.findIndex((own) => own.key === field.key);
		if (at >= 0) {
			const own = out[at]!;
			if ((field.type === 'group' || field.type === 'repeater') && own.type === field.type) out[at] = { ...own, fields: withSharedFields(field.fields, (own as Extract<Field, { fields: readonly Field[] }>).fields) } as Field;
			after = at;
			continue;
		}
		if (field.hidden || !isLanguageFree(field)) continue;
		out.splice(after + 1, 0, shareField(field));
		after += 1;
	}
	return out;
}

const withBangla = (config: AdminConfig): AdminConfig => {
	const bangla = BANGLA_FORMS[config.name];
	if (!bangla) return config;
	const english = config.fields({ services: [], sources: [] } as unknown as AdminContext);
	return { ...config, bn: { ...bangla, fields: withSharedFields(english, bangla.fields) } };
};

export const ADMIN_CONFIGS = [
	appointments,
	patients,
	income,
	payments,
	blog,
	caseStudies,
	services,
	expertise,
	fees,
	chambers,
	reviews,
	faq,
	videos,
].map((config) => withBangla(config as unknown as AdminConfig)) as readonly AdminConfig[];

export function getAdminConfig(name: string): AdminConfig | undefined {
	return ADMIN_CONFIGS.find((config) => config.name === name);
}

export function blankForm(config: AdminConfig, ctx: AdminContext): Values {
	const blank = emptyValue(config.fields(ctx));
	if (config.name === 'appointments') return { ...blank, status: 'pending' };
	if (config.name === 'fees') return { ...blank, category: 'offline', active: true, cta: { label: 'Book Appointment', href: '/book-appointment' } };
	if (config.name === 'chambers') return { ...blank, schedule: scheduleToForm({ days: [1, 2, 3, 4, 5], from: '10:00', to: '17:00', slotMinutes: 30 }) };
	if (config.name === 'reviews') return { ...blank, role: 'Patient', rating: 5 };
	if (config.name === 'patients') return { ...blank, gender: 'Female', visitType: 'offline' };
	if (config.name === 'income') return { ...blank, consultations: 1, income: 0, source: ctx.sources?.[0]?.id ?? '' };
	if (config.name === 'payments') return { ...blank, date: clinicToday(new Date()), source: ctx.hospitals?.[0]?.id ?? '', amount: '' };
	return blank;
}
