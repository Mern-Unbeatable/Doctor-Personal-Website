import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { stubBackendAbout } from '../../lib/chambers/test-support';
import Footer from '../layout/Footer.astro';
import GetInTouch from '../layout/GetInTouch.astro';
import Navbar from '../layout/Navbar.astro';
import About from './About.astro';
import AboutExpertise from './AboutExpertise.astro';
import AboutHero from './AboutHero.astro';
import AreasOfExpertise from './AreasOfExpertise.astro';
import BlogGrid from './BlogGrid.astro';
import BlogHero from './BlogHero.astro';
import BookAppointmentPage from './BookAppointmentPage.astro';
import CaseStudies from './CaseStudies.astro';
import CaseStudiesPage from './CaseStudiesPage.astro';
import ConsultationFees from './ConsultationFees.astro';
import ContactCards from './ContactCards.astro';
import ContactHero from './ContactHero.astro';
import ContactInfo from './ContactInfo.astro';
import EducationCredentials from './EducationCredentials.astro';
import ExpertisePage from './ExpertisePage.astro';
import Faq from './Faq.astro';
import FaqPage from './FaqPage.astro';
import Hero from './Hero.astro';
import MyServices from './MyServices.astro';
import PatientReviews from './PatientReviews.astro';
import ReadArticles from './ReadArticles.astro';
import ServicesGrid from './ServicesGrid.astro';
import ServicesIntro from './ServicesIntro.astro';
import TreatmentApproach from './TreatmentApproach.astro';
import WhyChooseMe from './WhyChooseMe.astro';

const BANGLA = /[ঀ-৲৴-৿]/;

/** The sections of every public page, rendered the way the Bangla website renders them. */
const SECTIONS: [name: string, component: any][] = [
	['Navbar', Navbar],
	['Hero', Hero],
	['About', About],
	['AboutHero', AboutHero],
	['EducationCredentials', EducationCredentials],
	['AboutExpertise', AboutExpertise],
	['WhyChooseMe', WhyChooseMe],
	['TreatmentApproach', TreatmentApproach],
	['AreasOfExpertise', AreasOfExpertise],
	['ExpertisePage', ExpertisePage],
	['MyServices', MyServices],
	['ServicesIntro', ServicesIntro],
	['ServicesGrid', ServicesGrid],
	['ConsultationFees', ConsultationFees],
	['ContactInfo', ContactInfo],
	['ContactHero', ContactHero],
	['ContactCards', ContactCards],
	['BookAppointmentPage', BookAppointmentPage],
	['CaseStudies', CaseStudies],
	['CaseStudiesPage', CaseStudiesPage],
	['Faq', Faq],
	['FaqPage', FaqPage],
	['PatientReviews', PatientReviews],
	['ReadArticles', ReadArticles],
	['BlogHero', BlogHero],
	['BlogGrid', BlogGrid],
	['GetInTouch', GetInTouch],
	['Footer', Footer],
];

/** Text that is allowed to stay in English letters: the doctor's degrees, e-mail addresses and the hidden spam trap. */
const ENGLISH_ALLOWED = [/^MBBS, FCPS \(Medicine\)$/, /@/, /^Website$/, /^(X|Facebook|Instagram|LinkedIn|YouTube)$/, /^[A-Z]{2}$/];

let container: Awaited<ReturnType<typeof AstroContainer.create>>;

beforeAll(async () => {
	stubBackendAbout();
	container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
});

const render = (component: any, locale: 'en' | 'bn') =>
	container.renderToString(component, { locals: { locale, pathname: '/' } });

/** The words a visitor reads (text between tags), one entry per piece of text. */
function visibleText(html: string): string[] {
	return html
		.replace(/<(script|style|template)\b[\s\S]*?<\/\1>/g, '')
		.replace(/<!--[\s\S]*?-->/g, '')
		.split(/<[^>]+>/)
		.map((text) => text.replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim())
		.filter(Boolean);
}

describe.each(SECTIONS)('%s in Bangla', (_name, component) => {
	test('shows Bangla text and no leftover English sentences', async () => {
		const text = visibleText(await render(component, 'bn'));
		expect(text.some((t) => BANGLA.test(t))).toBe(true);
		const english = text.filter((t) => /[A-Za-z]{3,}/.test(t) && !BANGLA.test(t) && !ENGLISH_ALLOWED.some((rule) => rule.test(t)));
		expect(english).toEqual([]);
	});

	test('every link to another page stays inside the Bangla website', async () => {
		const html = await render(component, 'bn');
		for (const [, href] of html.matchAll(/\bhref="(\/[^"]*)"/g)) {
			// The login page has one address for both languages: Bangla is asked for with ?lang=bn.
			if (/^\/(assets|_astro|favicon)/.test(href!) || href === '/login?lang=bn') continue;
			// The language switch is the one link that leads to the English page.
			if (/hreflang="en"/.test(html.slice(html.indexOf(`href="${href}"`) - 20, html.indexOf(`href="${href}"`) + 120))) continue;
			expect(href!.startsWith('/bn'), `${_name}: ${href}`).toBe(true);
		}
	});

	test('the English version is untouched (no Bangla, no /bn links)', async () => {
		// The language switch itself shows "বাং" and links to /bn, so it is left out of this check.
		const html = (await render(component, 'en')).replace(/<div[^>]*data-lang-switch[\s\S]*?<\/div>/, '');
		expect(BANGLA.test(visibleText(html).join(' '))).toBe(false);
		expect(/href="\/bn/.test(html)).toBe(false);
	});
});

describe('the language switch', () => {
	test('English page: "EN" is current, "বাং" links to the same page in Bangla', async () => {
		const html = await container.renderToString(Navbar, { locals: { locale: 'en', pathname: '/about' } });
		expect(html).toMatch(/aria-current="true"[^>]*data-lang="en"|data-lang="en"[^>]*aria-current="true"/);
		expect(html).toMatch(/href="\/bn\/about"[^>]*hreflang="bn"/);
	});

	test('Bangla page: "বাং" is current, "EN" links back to the English page', async () => {
		const html = await container.renderToString(Navbar, { locals: { locale: 'bn', pathname: '/about' } });
		expect(html).toMatch(/href="\/about"[^>]*hreflang="en"/);
		expect(html).toContain('aria-label="ভাষা"');
	});

	test('the home page switch goes to / and /bn', async () => {
		const en = await container.renderToString(Navbar, { locals: { locale: 'en', pathname: '/' } });
		const bn = await container.renderToString(Navbar, { locals: { locale: 'bn', pathname: '/' } });
		expect(en).toContain('href="/bn"');
		expect(bn).toMatch(/href="\/"[^>]*hreflang="en"/);
	});

	test('the page you are on is highlighted in the menu in both languages', async () => {
		for (const locale of ['en', 'bn'] as const) {
			const html = await container.renderToString(Navbar, { locals: { locale, pathname: '/blog' } });
			expect(html, locale).toMatch(/aria-current="page"[^>]*data-navbar-link|data-navbar-link[^>]*aria-current="page"/);
		}
	});
});
