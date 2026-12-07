import { splitLocale } from '../../lib/i18n/locale';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { stubBackendChambers } from '../../lib/chambers/test-support';
import { BLOG_POSTS } from '../../lib/blog/content';
import { CASE_STUDIES_PAGE } from '../../lib/case-studies/content';
import { EXPERTISE_PAGE_CARDS } from '../../lib/expertise/content';
import { SERVICES_PAGE_CARDS } from '../../lib/services-page/sample';

import About from './About.astro';
import AboutExpertise from './AboutExpertise.astro';
import AboutHero from './AboutHero.astro';
import AreasOfExpertise from './AreasOfExpertise.astro';
import BlogDetail from './BlogDetail.astro';
import BlogGrid from './BlogGrid.astro';
import BlogHero from './BlogHero.astro';
import BookAppointmentPage from './BookAppointmentPage.astro';
import CaseStudies from './CaseStudies.astro';
import CaseStudiesPage from './CaseStudiesPage.astro';
import CaseStudyDetail from './CaseStudyDetail.astro';
import ConsultationFees from './ConsultationFees.astro';
import ContactCards from './ContactCards.astro';
import ContactHero from './ContactHero.astro';
import ContactInfo from './ContactInfo.astro';
import EducationCredentials from './EducationCredentials.astro';
import ExpertiseDetail from './ExpertiseDetail.astro';
import ExpertisePage from './ExpertisePage.astro';
import Faq from './Faq.astro';
import FaqPage from './FaqPage.astro';
import Hero from './Hero.astro';
import MyServices from './MyServices.astro';
import PatientReviews from './PatientReviews.astro';
import PrivacyPage from './PrivacyPage.astro';
import ReadArticles from './ReadArticles.astro';
import ServiceDetail from './ServiceDetail.astro';
import ServicesGrid from './ServicesGrid.astro';
import ServicesIntro from './ServicesIntro.astro';
import TermsContent from './TermsContent.astro';
import TreatmentApproach from './TreatmentApproach.astro';
import WhyChooseMe from './WhyChooseMe.astro';

type Case = [name: string, component: any, props?: Record<string, unknown>];

const cases: Case[] = [
	['About', About],
	['AboutExpertise', AboutExpertise],
	['AboutHero', AboutHero],
	['AreasOfExpertise', AreasOfExpertise],
	['BlogDetail', BlogDetail, { post: BLOG_POSTS[0] }],
	['BlogGrid', BlogGrid],
	['BlogHero', BlogHero],
	['BookAppointmentPage', BookAppointmentPage],
	['CaseStudies', CaseStudies],
	['CaseStudiesPage', CaseStudiesPage],
	['CaseStudyDetail', CaseStudyDetail, { study: CASE_STUDIES_PAGE[0] }],
	['ConsultationFees', ConsultationFees],
	['ContactCards', ContactCards],
	['ContactHero', ContactHero],
	['ContactInfo', ContactInfo],
	['EducationCredentials', EducationCredentials],
	['ExpertiseDetail', ExpertiseDetail, { item: EXPERTISE_PAGE_CARDS[0] }],
	['ExpertisePage', ExpertisePage],
	['Faq', Faq],
	['FaqPage', FaqPage],
	['Hero', Hero],
	['MyServices', MyServices],
	['PatientReviews', PatientReviews],
	['PrivacyPage', PrivacyPage],
	['ReadArticles', ReadArticles],
	['ServiceDetail', ServiceDetail, { service: SERVICES_PAGE_CARDS[0] }],
	['ServicesGrid', ServicesGrid],
	['ServicesIntro', ServicesIntro],
	['TermsContent', TermsContent],
	['TreatmentApproach', TreatmentApproach],
	['WhyChooseMe', WhyChooseMe],
];

const STATIC_ROUTES = [
	'/',
	'/about',
	'/areas-of-expertise',
	'/blog',
	'/book-appointment',
	'/case-study',
	'/contact',
	'/faq',
	'/privacy',
	'/services',
	'/terms',
];
const KNOWN_ROUTES = new Set([
	...STATIC_ROUTES,
	...BLOG_POSTS.map((p) => `/blog/${p.slug}`),
	...CASE_STUDIES_PAGE.map((s) => `/case-study/${s.slug}`),
	...EXPERTISE_PAGE_CARDS.map((e) => `/areas-of-expertise/${e.slug}`),
	...SERVICES_PAGE_CARDS.map((s) => `/services/${s.slug}`),
]);

let container: Awaited<ReturnType<typeof AstroContainer.create>>;

beforeAll(async () => {
	stubBackendChambers();
	container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
});

const render = (component: any, props?: Record<string, unknown>) =>
	container.renderToString(component, props ? { props } : undefined);

describe.each(cases)('%s', (_name, component, props) => {
	test('renders non-empty markup without unresolved placeholders', async () => {
		const html = await render(component, props);
		expect(html.trim().length).toBeGreaterThan(100);
		expect(html).not.toMatch(/undefined|\[object Object\]|NaN/);
		// Astro does not interpolate inside quoted attributes (unlike Svelte): `class="{X} y"` ships literally.
		expect(html).not.toMatch(/="[^"]*\{[A-Z_][A-Z_.]*\}/);
	});

	test('images have alt text and intrinsic dimensions', async () => {
		const html = await render(component, props);
		for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
			expect(tag, tag).toMatch(/\balt="[^"]*"/);
			expect(tag, tag).toMatch(/\bwidth="\d+"/);
			expect(tag, tag).toMatch(/\bheight="\d+"/);
		}
	});

	test('aria-labelledby targets exist and internal links resolve to real routes', async () => {
		const html = await render(component, props);
		const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
		for (const [, target] of html.matchAll(/aria-labelledby="([^"]+)"/g)) {
			expect(ids.has(target), `missing #${target}`).toBe(true);
		}
		for (const [, href] of html.matchAll(/\bhref="(\/[^"]*)"/g)) {
			// A Bangla link (/bn/about) is the same route as the English one (/about).
			const path = splitLocale(href.split(/[?#]/)[0].replace(/\/$/, '') || '/').path;
			if (path.startsWith('/assets') || path.startsWith('/_astro') || path === '/favicon.svg') continue;
			expect(KNOWN_ROUTES.has(path), `broken internal link: ${href}`).toBe(true);
		}
	});
});

describe('page-level expectations', () => {
	test('Service detail renders every paragraph, the extra approach paragraph and all list lines', async () => {
		const service = SERVICES_PAGE_CARDS[0]!;
		const html = (await render(ServiceDetail, { service })).replaceAll('&#39;', "'").replaceAll('&amp;', '&');
		const lines = [...service.paragraphs, service.approach, service.approachMore, ...service.includes, ...service.audience.items, ...service.whyChoose.items];
		for (const line of lines) expect(html, line).toContain(line);
		expect(html.indexOf(service.approach)).toBeLessThan(html.indexOf(service.approachMore));
	});


	test('Education photo on the About page is the graduation portrait', async () => {
		const html = await render(EducationCredentials);
		expect(html).toContain('src="/assets/education-certified.webp"');
		expect(html).toContain('loading="lazy"');
	});

	test('Hero has a single h1 and no navbar of its own (the page layout renders the bar, so it can float above every section)', async () => {
		const html = await render(Hero);
		expect(html).not.toContain('data-placement=');
		expect(html.match(/<h1\b/g)).toHaveLength(1);
	});

	test('Contact section hydrates exactly one appointment form island', async () => {
		const html = await render(ContactInfo);
		expect(html.match(/<astro-island/g)).toHaveLength(1);
	});
});
