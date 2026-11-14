import type { ModuleId } from './permissions';
import type { WorkspaceItem } from './workspace';

/**
 * What a compounder works on, taken from the real website content: the blog posts, the questions, the services, the
 * packages, the chambers and the reviews that are on the site now. Only public content is used. Appointments,
 * patients, documents and the About text stay as examples, because they are private or have no list of their own.
 */

export interface SiteContent {
	blog: readonly { id: string; title: string }[];
	faq: readonly { id: string; question: string }[];
	services: readonly { id: string; title: string }[];
	expertise: readonly { id: string; title: string }[];
	caseStudies: readonly { id: string; title: string }[];
	plans: readonly { id: string; name: string }[];
	chambers: readonly { id: string; name: string; offlineFee: string }[];
	onlineFee: string;
	reviews: readonly { id: string; name: string; quote: string }[];
}

const MAX_QUOTE = 60;

const shorten = (text: string): string => (text.length > MAX_QUOTE ? `${text.slice(0, MAX_QUOTE - 1).trimEnd()}…` : text);

const entry = (id: string, title: string): WorkspaceItem => ({ id, title, status: 'published' });

/** The modules that have real items. Left out: appointments, patients, about and documents. */
export function realWorkspaceItems(content: SiteContent): Partial<Record<ModuleId, WorkspaceItem[]>> {
	const out: Partial<Record<ModuleId, WorkspaceItem[]>> = {};
	const set = (module: ModuleId, items: WorkspaceItem[]) => {
		if (items.length > 0) out[module] = items;
	};
	set('blog', content.blog.map((post) => entry(`blog-${post.id}`, post.title)));
	set('faq', content.faq.map((item) => entry(`faq-${item.id}`, item.question)));
	set('website', [
		...content.services.map((item) => entry(`service-${item.id}`, item.title)),
		...content.expertise.map((item) => entry(`expertise-${item.id}`, item.title)),
		...content.caseStudies.map((item) => entry(`case-${item.id}`, item.title)),
	]);
	set('packages', content.plans.map((plan) => entry(`plan-${plan.id}`, plan.name)));
	set('chambers', content.chambers.map((chamber) => entry(`chamber-${chamber.id}`, chamber.name)));
	set('fees', [
		...content.chambers.map((chamber) => entry(`fee-${chamber.id}`, `${chamber.name}: ${chamber.offlineFee}`)),
		...(content.onlineFee ? [entry('fee-online', `Online video: ${content.onlineFee}`)] : []),
	]);
	set('reviews', content.reviews.map((review) => entry(`review-${review.id}`, `${review.name}: ${shorten(review.quote)}`)));
	return out;
}
