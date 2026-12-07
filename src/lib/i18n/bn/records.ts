import type { CaseStudy } from '../../case-studies/content';
import type { Loose } from '../localize';
import { caseStudiesLongBn } from './long-cases';

/**
 * Built-in Bangla for the items that ship with the site, keyed by item id.
 * They are attached to the items as their `bn` field, so the doctor sees and edits the same text in the dashboard.
 * The long text of the blog, services, areas of expertise and case studies is in the long-*.ts files next to this one.
 */

type By<T> = Record<string, Loose<T>>;

const caseStudiesShortBn: By<CaseStudy> = {
	'diabetes-management': {
		image: { alt: 'রোগীর আঙুলে পালস অক্সিমিটার লাগাচ্ছেন চিকিৎসাকর্মী' }, title: 'সমন্বিত ডায়াবেটিস ব্যবস্থাপনা' },
	'type2-diabetes': {
		image: { alt: 'রোগীর আঙুল খুঁচিয়ে গ্লুকোজ পরীক্ষার প্রস্তুতি নিচ্ছেন চিকিৎসক' }, title: 'টাইপ-২ ডায়াবেটিস কার্যকরভাবে নিয়ন্ত্রণ' },
	'multiple-chronic-conditions': {
		image: { alt: 'ক্লিপবোর্ডে রোগীর সেবা-পরিকল্পনা দেখছেন চিকিৎসাকর্মী' }, title: 'একাধিক দীর্ঘমেয়াদি রোগের ব্যবস্থাপনা' },
	'preventive-long-term-wellness': {
		image: { alt: 'প্রতিরোধমূলক সেবার সময় স্টেথোস্কোপ হাতে চিকিৎসক' }, title: 'দীর্ঘমেয়াদি সুস্থতার জন্য প্রতিরোধমূলক সেবা' },
	'blood-pressure-control': {
		image: { alt: 'ফলোআপ ভিজিটে রোগীর রক্তচাপ মাপছেন চিকিৎসক' }, title: 'উচ্চ রক্তচাপ দীর্ঘমেয়াদে নিয়ন্ত্রণ' },
	'thyroid-energy': {
		image: { alt: 'থাইরয়েড পরীক্ষার সময় রোগীর গলা পরীক্ষা করছেন চিকিৎসক' }, title: 'থাইরয়েডের সেবায় শক্তি ফিরে পাওয়া' },
};

/** Title, date and introduction from this file, the full article text from long-blog.ts. */
function withLong<T>(short: By<T>, long: By<T>): By<T> {
	return Object.fromEntries(Object.entries(short).map(([id, item]) => [id, { ...item, ...long[id] }]));
}

const caseStudiesBn = withLong(caseStudiesShortBn, caseStudiesLongBn);

/** All built-in translations of saved records, keyed by collection name. */
export const RECORD_TRANSLATIONS = {
	'case-studies': caseStudiesBn,
} as const;
