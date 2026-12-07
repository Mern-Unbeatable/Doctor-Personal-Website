import type { CaseStudy } from '../../case-studies/content';
import type { ExpertiseCard } from '../../expertise/content';
import type { VideoItem } from '../../videos/content';
import type { Loose } from '../localize';
import { VIDEOS_BN } from './videos';
import { caseStudiesLongBn } from './long-cases';
import { expertiseLongBn } from './long-expertise';

/**
 * Built-in Bangla for the items that ship with the site, keyed by item id.
 * They are attached to the items as their `bn` field, so the doctor sees and edits the same text in the dashboard.
 * The long text of the blog, services, areas of expertise and case studies is in the long-*.ts files next to this one.
 */

type By<T> = Record<string, Loose<T>>;

const expertiseShortBn: By<ExpertiseCard> = {
	hypertension: {
		image: { alt: 'ডিজিটাল মনিটরে রোগীর রক্তচাপ মাপছেন চিকিৎসক' },
		title: 'উচ্চ রক্তচাপের ব্যবস্থাপনা',
		intro: 'হাইপারটেনশন বা উচ্চ রক্তচাপ মানে ধমনির দেয়ালে রক্তের চাপ স্বাভাবিকের চেয়ে বেশি থাকা। অনেকে বছরের পর বছর ভালো বোধ করলেও এই চাপ নীরবে হৃৎপিণ্ড, মস্তিষ্ক, কিডনি ও চোখের ওপর ধকল ফেলে। রিডিংয়ের পেছনের ধরনটি খুঁজে বের করা এবং দুই ভিজিটের মাঝেও মেনে চলা যায়, এমন একটি পরিকল্পনা তৈরির ওপর ডা. টমাস জোর দেন।',
	},
	'heart-thyroid': {
		image: { alt: 'থাইরয়েডের আল্ট্রাসাউন্ড পরীক্ষা করছেন চিকিৎসক' },
		title: 'হৃৎপিণ্ড ও থাইরয়েডের সেবা',
		intro: 'হৃৎপিণ্ড ও থাইরয়েডের সমস্যা প্রায়ই একই জায়গায় ধরা দেয়: শক্তি, ওজন, নাড়ির গতি এবং কত সহজে দম ফুরিয়ে আসে। থাইরয়েড হরমোন হৃৎপিণ্ডের গতি বাড়াতে বা কমাতে পারে, আবার হৃৎপিণ্ডের ওপর চাপ এই লক্ষণগুলোর অনুভূতি বদলে দিতে পারে। ডা. টমাস দুটি ব্যবস্থাই একসঙ্গে দেখেন, যাতে চিকিৎসা শুধু সবচেয়ে চোখে পড়া লক্ষণে নয়, আসল কারণে লক্ষ্য রাখে।',
	},
	respiratory: {
		image: { alt: 'স্টেথোস্কোপ দিয়ে রোগীর ফুসফুসের শব্দ শুনছেন চিকিৎসক' },
		title: 'শ্বাসতন্ত্রের রোগ',
		intro: 'শ্বাসতন্ত্রের সেবায় দেখা হয় কাশি, শ্বাসের সঙ্গে শিসের মতো শব্দ, বুক চেপে ধরা ও শ্বাসকষ্ট এবং এগুলো যে কারণে বাড়ে, সেসব। অল্প দিনের সংক্রমণ আর দীর্ঘমেয়াদি ফুসফুসের রোগ শুরুতে একই রকম মনে হতে পারে। ডা. টমাস মনোযোগ দিয়ে রোগের বিবরণ শুনে ও শারীরিক পরীক্ষা করে শুরু করেন, যাতে চিকিৎসা ধরনের সঙ্গে মেলে, তা হোক হঠাৎ বাড়াবাড়ি, সংক্রমণ কিংবা এমন রোগ, যাতে নিয়মিত ফলোআপ লাগে।',
	},
	'diabetes-hypertension': {
		image: { alt: 'ক্লিনিক ভিজিটে রক্তচাপ মাপছেন চিকিৎসক' },
		title: 'ডায়াবেটিস ও উচ্চ রক্তচাপ',
		intro: 'ডায়াবেটিস ও উচ্চ রক্তচাপ প্রায়ই একসঙ্গে দেখা দেয়, আর একটি অন্যটিকে হৃৎপিণ্ড, কিডনি, স্নায়ু ও চোখের জন্য আরও ক্ষতিকর করে তোলে। শুধু শর্করা বা শুধু চাপের চিকিৎসা করলে ঝুঁকির একটি অংশ থেকেই যায়। ডা. টমাস একই ভিজিটে দুটিই দেখেন, যাতে খাবার, শারীরিক পরিশ্রম, ওষুধ ও ল্যাব ফলোআপ, সবই একই লক্ষ্যে চলে।',
	},
	'preventive-screenings': {
		image: { alt: 'রোগীর সঙ্গে প্রতিরোধমূলক স্ক্রিনিং পর্যালোচনা করছেন চিকিৎসাকর্মী' },
		title: 'প্রতিরোধমূলক স্বাস্থ্য স্ক্রিনিং',
		intro: 'প্রতিরোধমূলক স্ক্রিনিংয়ে সমস্যা খুঁজে দেখা হয় তখনই, যখন চিকিৎসা তুলনামূলক সহজ। রক্তচাপ, রক্তের শর্করা, কোলেস্টেরল এবং কয়েক ধরনের ক্যানসার অনেক দূর এগোনো পর্যন্ত নীরব থাকতে পারে। ডা. টমাস আপনার বয়স, লিঙ্গ, পারিবারিক ইতিহাস এবং শেষ চেকআপের পর কত সময় গেছে, তা দেখে পরীক্ষার তালিকা তৈরি করেন, তারপর বুঝিয়ে দেন কোন পরীক্ষা এখন জরুরি আর কোনটি পরে করলেও চলবে।',
	},
	gastrointestinal: {
		image: { alt: 'পরামর্শের সময় রোগীকে পরীক্ষা করছেন চিকিৎসাকর্মী' },
		title: 'পরিপাকতন্ত্রের স্বাস্থ্যসেবা',
		intro: 'পরিপাকতন্ত্রের সেবায় পড়ে পেটে ব্যথা, অম্লতা, পেট ফাঁপা, বমি বমি ভাব এবং মলত্যাগের অভ্যাসে পরিবর্তন। হজমের সমস্যা আসতে পারে খাবার, ওষুধ, সংক্রমণ কিংবা এমন কোনো রোগ থেকে, যা আরও খুঁটিয়ে দেখা দরকার। ডা. টমাস বিস্তারিত বিবরণ শুনে শুরু করেন, যাতে পরের পরীক্ষাটি হয় যথাযথটিই, প্রশ্নের উত্তর দেয় না এমন দীর্ঘ পরীক্ষার তালিকা নয়।',
	},
};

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

const expertiseBn = withLong(expertiseShortBn, expertiseLongBn);
const caseStudiesBn = withLong(caseStudiesShortBn, caseStudiesLongBn);

/** The sample videos: the Bangla title, and the Bangla description of the picture. */
const videosBn: By<VideoItem> = Object.fromEntries(Object.entries(VIDEOS_BN).map(([id, video]) => [id, { title: video.title, thumbnail: { alt: video.alt } }]));

/** All built-in translations of saved records, keyed by collection name. */
export const RECORD_TRANSLATIONS = {
	'case-studies': caseStudiesBn,
	expertise: expertiseBn,
	videos: videosBn,
} as const;
