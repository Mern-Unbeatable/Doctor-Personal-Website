import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer as getSvelteRenderer } from '@astrojs/svelte/container-renderer';
import { beforeAll, describe, expect, test } from 'vitest';
import { SECTION_HEADING } from '../../lib/ui/classes';
import About from './About.astro';
import AboutExpertise from './AboutExpertise.astro';
import AreasOfExpertise from './AreasOfExpertise.astro';
import CaseStudies from './CaseStudies.astro';
import ConsultationFees from './ConsultationFees.astro';
import ContactInfo from './ContactInfo.astro';
import EducationCredentials from './EducationCredentials.astro';
import Faq from './Faq.astro';
import MyServices from './MyServices.astro';
import PatientReviews from './PatientReviews.astro';
import ReadArticles from './ReadArticles.astro';
import TreatmentApproach from './TreatmentApproach.astro';
import WhyChooseMe from './WhyChooseMe.astro';

/** The section headings must all be one size, in English and in Bangla. */
const SECTIONS: [string, any][] = [
	['About', About],
	['AboutExpertise', AboutExpertise],
	['AreasOfExpertise', AreasOfExpertise],
	['CaseStudies', CaseStudies],
	['ConsultationFees', ConsultationFees],
	['ContactInfo', ContactInfo],
	['EducationCredentials', EducationCredentials],
	['Faq', Faq],
	['MyServices', MyServices],
	['PatientReviews', PatientReviews],
	['ReadArticles', ReadArticles],
	['TreatmentApproach', TreatmentApproach],
	['WhyChooseMe', WhyChooseMe],
];

let container: Awaited<ReturnType<typeof AstroContainer.create>>;

beforeAll(async () => {
	container = await AstroContainer.create({ renderers: await loadRenderers([getSvelteRenderer()]) });
});

describe('section headings', () => {
	test('the shared style is 44px on a wide screen, scaling down, bold, 1.1 line height', () => {
		expect(SECTION_HEADING).toContain('text-[clamp(1.85rem,3.8vw,2.75rem)]');
		expect(SECTION_HEADING).toContain('font-bold');
		expect(SECTION_HEADING).toContain('leading-[1.1]');
		expect(SECTION_HEADING).toContain('tracking-[-0.03em]');
	});

	describe.each(SECTIONS)('%s', (_name, component) => {
		for (const locale of ['en', 'bn'] as const) {
			test(`its heading uses the shared style (${locale})`, async () => {
				const html = await container.renderToString(component, { locals: { locale, pathname: '/' } });
				const heading = /<h2\b[^>]*>/.exec(html)?.[0] ?? '';
				expect(heading, 'no <h2> found').not.toBe('');
				for (const part of SECTION_HEADING.split(' ')) expect(heading, part).toContain(part);
				// no other font size on the heading: it must not carry a second text-[...] size class
				expect((heading.match(/text-\[clamp/g) ?? []).length).toBe(1);
			});
		}
	});
});
