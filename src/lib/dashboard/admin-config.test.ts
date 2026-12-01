import { describe, expect, test } from 'vitest';
import {
	getBlogPosts,
	getCaseStudies,
	getChambers,
	getExpertise,
	getFaqItems,
	getFeaturedServices,
	getFeePlans,
	getReviews,
	getServices,
	getServiceOptions,
} from '../store/collections';
import {
	ADMIN_CONFIGS,
	blankForm,
	clinicFromForm,
	clinicToForm,
	CLINIC_FIELDS,
	formatDate,
	formatTime,
	getAdminConfig,
	type AdminConfig,
} from './admin-config';
import { cleanValue as cleanSchemaValue, type Field } from './schema';
import { sanitizeRich } from '../rich-text/sanitize';

/** Cleaned as the server cleans a form (rich text included). */
const cleanValue = (fields: readonly Field[], input: unknown) => cleanSchemaValue(fields, input, '', sanitizeRich);
import { getClinic } from '../store/collections';

const ctx = { services: getServiceOptions() };

const seeds: Record<string, readonly { id: string }[]> = {
	blog: getBlogPosts(),
	'case-studies': getCaseStudies(),
	services: getServices(),
	'featured-services': getFeaturedServices(),
	expertise: getExpertise(),
	fees: getFeePlans(),
	chambers: getChambers(),
	reviews: getReviews(),
	faq: getFaqItems(),
};

/** Treat missing and empty optional lists the same when comparing. */
function normalize(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(normalize);
	if (value && typeof value === 'object') {
		return Object.fromEntries(
			Object.entries(value as Record<string, unknown>)
				.filter(([, v]) => v !== undefined && !(Array.isArray(v) && v.length === 0))
				.map(([k, v]) => [k, normalize(v)]),
		);
	}
	return value;
}

describe('admin config registry', () => {
	test('covers every kind of record with a unique name', () => {
		const names = ADMIN_CONFIGS.map((c) => c.name);
		expect(names).toEqual(['appointments', 'patients', 'income', 'blog', 'case-studies', 'services', 'featured-services', 'expertise', 'fees', 'chambers', 'reviews', 'faq', 'videos']);
		expect(getAdminConfig('blog')?.singular).toBe('blog post');
		expect(getAdminConfig('nope')).toBeUndefined();
	});

	test('every config has fields, columns and a description', () => {
		for (const config of ADMIN_CONFIGS) {
			expect(config.fields(ctx).length, config.name).toBeGreaterThan(0);
			expect(config.columns.length, config.name).toBeGreaterThan(1);
			expect(config.description.length, config.name).toBeGreaterThan(20);
		}
	});
});

describe('every existing website item passes through its own edit form without loss', () => {
	for (const [name, items] of Object.entries(seeds)) {
		test(name, () => {
			const config = getAdminConfig(name) as AdminConfig;
			const fields = config.fields(ctx);
			expect(items.length).toBeGreaterThan(0);
			for (const item of items) {
				const { value, errors } = cleanValue(fields, config.toForm(item));
				expect(errors, `${name}:${item.id}`).toEqual({});
				const rebuilt = config.fromForm(value, item, items);
				// A rating is a whole number now: an older 4.9 is saved as 5.0 the next time it is edited.
				const expected = name === 'reviews' ? { ...item, rating: Math.round(Number.parseFloat(String((item as { rating?: unknown }).rating))).toFixed(1) } : item;
				expect(normalize(rebuilt), `${name}:${item.id}`).toEqual(normalize(expected));
			}
		});
	}
});

describe('creating records', () => {
	test('a new blog post gets a slug, href, title and meta from the form', () => {
		const config = getAdminConfig('blog') as AdminConfig;
		const form = {
			...blankForm(config, ctx),
			titleLead: 'Sleep Matters:',
			titleRest: 'A Doctor\'s Guide',
			date: 'March 1, 2026',
			image: { src: '/assets/dr.webp', alt: 'x', width: 10, height: 10 },
			intro: 'Good sleep protects your heart.',
			sections: [{ heading: 'Why', body: 'Because.' }],
		};
		const { value, errors } = cleanValue(config.fields(ctx), form);
		expect(errors).toEqual({});
		const post = config.fromForm(value, undefined, seeds.blog!) as unknown as { slug: string; href: string; title: string; meta: string; id: string };
		expect(post.slug).toBe('sleep-matters-a-doctor-s-guide');
		expect(post.href).toBe('/blog/sleep-matters-a-doctor-s-guide');
		expect(post.title).toBe("Sleep Matters: A Doctor's Guide");
		expect(post.meta).toBe('March 1, 2026');
		expect(post.id).toBe(post.slug);
	});

	test('a duplicate title gets a numbered slug instead of overwriting', () => {
		const config = getAdminConfig('faq') as AdminConfig;
		const existing = seeds.faq![0] as unknown as { question: string };
		const { value } = cleanValue(config.fields(ctx), { question: existing.question, answer: 'Another answer.' });
		const created = config.fromForm(value, undefined, seeds.faq!);
		expect(seeds.faq!.map((f) => f.id)).not.toContain(created.id);
	});

	test('editing keeps the slug so public links never break', () => {
		const config = getAdminConfig('blog') as AdminConfig;
		const post = seeds.blog![0] as unknown as { id: string; slug: string; titleLead: string };
		const form = { ...config.toForm(post), titleLead: 'A Completely New Headline' };
		const { value } = cleanValue(config.fields(ctx), form);
		const updated = config.fromForm(value, post, seeds.blog!) as unknown as { slug: string; href: string };
		expect(updated.slug).toBe(post.slug);
		expect(updated.href).toBe(`/blog/${post.slug}`);
	});

	test('only one fee plan can be highlighted', () => {
		const config = getAdminConfig('fees') as AdminConfig & { afterSave: NonNullable<AdminConfig['afterSave']> };
		const plans = getFeePlans().map((p) => ({ ...p }));
		const target = { ...plans[0]!, featured: true };
		const next = config.afterSave(plans.map((p) => (p.id === target.id ? target : p)), target) as unknown as { featured: boolean; category?: string }[];
		const featured = (category: string) => next.filter((p) => p.featured && (p.category ?? 'offline') === category);
		// highlighting an offline plan leaves exactly one offline highlight and keeps the online one
		expect(featured('offline')).toHaveLength(1);
		expect(featured('online')).toHaveLength(1);
	});

	test('fee plans are listed under Offline and Online tabs and can be put in order', () => {
		const config = getAdminConfig('fees') as AdminConfig;
		expect(config.filter?.options.map((option) => option.value)).toEqual(['offline', 'online']);
		expect(config.filter?.of(getFeePlans()[0] as never)).toBe('offline');
		expect(config.filter?.of(getFeePlans().at(-1) as never)).toBe('online');
		expect(config.reorder?.groupOf(getFeePlans().at(-1) as never)).toBe('online');
		expect(getAdminConfig('chambers')?.reorder).toBeDefined();
		expect(getAdminConfig('faq')?.reorder).toBeUndefined();
	});

	test('a chamber has a name, address, fee and weekly hours', () => {
		const config = getAdminConfig('chambers') as AdminConfig;
		const keys = config.fields(ctx).map((field) => field.key);
		expect(keys).toEqual(['name', 'address', 'offlineFee', 'schedule', 'image']);
		const schedule = config.fields(ctx).find((field) => field.key === 'schedule') as unknown as { fields: { key: string }[] };
		expect(schedule.fields.map((field) => field.key)).toEqual(['days', 'from', 'to']);
	});

	test('a home service card has no link field; its link is worked out from the title', () => {
		const config = getAdminConfig('featured-services') as AdminConfig;
		expect(config.fields(ctx).map((f) => f.key)).toEqual(['title', 'image']);
		expect(config.columns.map((c) => c.label)).not.toContain('Links to');

		const related = { services: getServices().map((s) => ({ title: s.title, href: s.href })) };
		const image = { src: '/assets/x.webp', alt: 'x', width: 1, height: 1 };
		const general = related.services[0]!;

		// a new card with the title of a service opens that service page (any capital letters)
		const matched = config.fromForm({ title: general.title.toUpperCase(), image }, undefined, [], related) as unknown as { href: string };
		expect(matched.href).toBe(general.href);
		// a title with no service page opens the Services list
		const other = config.fromForm({ title: 'Brand New Card', image }, undefined, [], related) as unknown as { href: string };
		expect(other.href).toBe('/services');

		// an existing card keeps its link while the title is unchanged, and gets a new one when the title changes
		const card = { id: 'c', title: 'Heart Card', href: '/areas-of-expertise/heart-thyroid-care', image };
		const kept = config.fromForm({ title: 'Heart Card', image }, card, [card], related) as unknown as { href: string };
		expect(kept.href).toBe('/areas-of-expertise/heart-thyroid-care');
		const changed = config.fromForm({ title: general.title, image }, card, [card], related) as unknown as { href: string };
		expect(changed.href).toBe(general.href);
	});

	test('a fee plan button asks only for its text; the link is kept automatically', () => {
		const config = getAdminConfig('fees') as AdminConfig;
		const cta = config.fields(ctx).find((f) => f.key === 'cta') as unknown as { fields: { key: string }[] };
		expect(cta.fields.map((f) => f.key)).toEqual(['label']);

		// a new plan opens the booking form
		const created = config.fromForm({ name: 'Plan', price: '$10', period: '/visit', features: ['A'], cta: { label: 'Start' } }, undefined, []) as unknown as { cta: { label: string; href: string } };
		expect(created.cta).toEqual({ label: 'Start', href: '/book-appointment' });
		// "/visit" and the list heading are fixed text, not form fields.
		expect(config.fields(ctx).map((f) => f.key)).not.toContain('period');
		expect(config.fields(ctx).map((f) => f.key)).not.toContain('includesLabel');
		expect(created).toMatchObject({ period: '/visit', includesLabel: "What's included:" });

		// an existing plan keeps whatever link it already has
		const plan = { ...getFeePlans()[0]!, cta: { label: 'Old', href: '/contact' } };
		const updated = config.fromForm({ ...config.toForm(plan), cta: { label: 'New' } }, plan, [plan]) as unknown as { cta: { label: string; href: string } };
		expect(updated.cta).toEqual({ label: 'New', href: '/contact' });
	});

	test('reviews take a whole rating from 1 to 5 and store it as a one-decimal string', () => {
		const config = getAdminConfig('reviews') as AdminConfig;
		const { value } = cleanValue(config.fields(ctx), { quote: 'Great', name: 'Pat Q.', role: '', rating: '4' });
		const review = config.fromForm(value, undefined, []) as unknown as { rating: string; role: string };
		expect(review.rating).toBe('4.0');
		expect(review.role).toBe('Patient');
		// A decimal or a number outside 1 to 5 is refused.
		for (const rating of ['4.8', '0', '6']) expect(cleanValue(config.fields(ctx), { quote: 'Great', name: 'Pat Q.', rating }).errors.rating).toBeTruthy();
		// The Bangla tab writes it in Bangla digits: ৪ is read as 4.
		expect(cleanValue(config.fields(ctx), { quote: 'Great', name: 'Pat Q.', rating: '৪' }).value.rating).toBe(4);
		const bangla = config.bn!.fields.find((field) => field.key === 'rating')!;
		expect(bangla).toMatchObject({ shared: true, digits: 'bn' });
		// An older decimal rating opens as the nearest whole number.
		expect(config.toForm({ id: 'x', quote: 'q', name: 'n', role: 'Patient', rating: '4.8' } as never).rating).toBe(5);
	});
});

describe('appointments and patients', () => {
	test('an appointment needs a patient, a service from the list and a date', () => {
		const config = getAdminConfig('appointments') as AdminConfig;
		const bad = cleanValue(config.fields(ctx), { patient: '', service: 'Not a service', date: '', status: 'pending' });
		expect(bad.errors.patient).toBeDefined();
		expect(bad.errors.service).toBeDefined();
		expect(bad.errors.date).toBeDefined();
		const good = cleanValue(config.fields(ctx), { patient: 'Jo', service: ctx.services[0], date: '2026-11-10', time: '09:30', status: 'pending' });
		expect(good.errors).toEqual({});
		const created = config.fromForm(good.value, undefined, []) as unknown as { id: string; source: string; createdAt: string };
		expect(created.id).toMatch(/^apt-/);
		expect(created.source).toBe('dashboard');
		expect(created.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
	});

	test('time and date are shown in a friendly format', () => {
		expect(formatTime('14:30')).toBe('2:30 PM');
		expect(formatTime('00:05')).toBe('12:05 AM');
		expect(formatTime('')).toBe('To be set');
		expect(formatDate('2026-11-09')).toBe('Mon, Nov 9');
	});

	test('appointments have status tabs', () => {
		const config = getAdminConfig('appointments') as AdminConfig;
		expect(config.filter?.options.map((o) => o.value)).toEqual(['pending', 'confirmed', 'completed', 'cancelled']);
	});
});

describe('clinic settings form', () => {
	test('the current clinic settings pass through the form unchanged', () => {
		const clinic = getClinic();
		const { value, errors } = cleanValue(CLINIC_FIELDS, clinicToForm(clinic));
		expect(errors).toEqual({});
		expect(clinicFromForm(value)).toEqual(clinic);
	});
});

describe('income entries', () => {
	const config = getAdminConfig('income')!;
	const sources = [
		{ id: 'popular-clinic', name: 'Popular Clinic' },
		{ id: 'online', name: 'Online video' },
	];
	const context = { services: [], sources };
	const form = { date: '2026-11-10', source: 'popular-clinic', consultations: '4', income: '280', note: '' };

	test('the chamber list holds every chamber and the online clinic', () => {
		const field = config.fields(context).find((f) => f.key === 'source') as unknown as { options: { value: string }[] };
		expect(field.options.map((o) => o.value)).toEqual(['popular-clinic', 'online']);
	});

	test('a good entry is saved with the place name, whole patients and two-digit money', () => {
		const { value, errors } = cleanValue(config.fields(context), { ...form, income: '280.5' });
		expect(errors).toEqual({});
		expect(config.validate?.(value)).toEqual({});
		const entry = config.fromForm(value, undefined, [], { services: [], sources }) as unknown as { sourceName: string; consultations: number; income: number; id: string };
		expect(entry).toMatchObject({ sourceName: 'Popular Clinic', consultations: 4, income: 280.5 });
		expect(entry.id).toMatch(/^inc-/);
	});

	test('missing figures and an unknown chamber are rejected', () => {
		const { errors } = cleanValue(config.fields(context), { date: '', source: 'nowhere', consultations: '0', income: '' });
		expect(Object.keys(errors).sort()).toEqual(['consultations', 'date', 'income', 'source']);
	});

	test('zero money, three decimals and a far future day are rejected by the extra checks', () => {
		expect(config.validate?.({ ...form, income: 0 })).toHaveProperty('income');
		expect(config.validate?.({ ...form, income: '10.123' })).toHaveProperty('income');
		expect(config.validate?.({ ...form, date: '2999-01-01' })).toHaveProperty('date');
	});

	test('editing keeps the saved place name when the chamber list is not at hand', () => {
		const existing = { id: 'inc-1', date: '2026-11-10', source: 'old', sourceName: 'Old Chamber', consultations: 1, income: 10, note: '' };
		const { value } = cleanValue([{ key: 'source', label: 'c', type: 'select', options: [{ value: 'old', label: 'Old' }] }], { source: 'old' });
		expect(config.fromForm({ ...form, ...value, source: 'old' }, existing, [])).toMatchObject({ sourceName: 'Old Chamber' });
	});

});
