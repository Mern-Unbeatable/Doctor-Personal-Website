import type { AboutCard, AboutChanges, AboutPictures, AboutRecord, AboutText, Bilingual } from '../api/backend';

/** The dashboard form for the About page and its checks. The backend keeps every text in English and Bangla. */

export type AboutSection = 'hero' | 'education' | 'expertise' | 'whyChoose' | 'approach' | 'chambers';

export const ABOUT_SECTIONS: readonly { key: AboutSection; label: string }[] = [
	{ key: 'hero', label: 'Top of the page' },
	{ key: 'education', label: 'Education and credentials' },
	{ key: 'expertise', label: 'Areas of expertise' },
	{ key: 'whyChoose', label: 'Why choose me' },
	{ key: 'approach', label: 'Treatment approach' },
	{ key: 'chambers', label: 'Where I see patients' },
];

/** Which picture each section holds, and whether the backend needs it for the first save (the online card picture is optional). */
export const SECTION_PICTURE: Partial<Record<AboutSection, keyof AboutPictures>> = { hero: 'image', education: 'educationImage', expertise: 'expertiseImage', chambers: 'onlineImage' };
export const REQUIRED_PICTURES: readonly (keyof AboutPictures)[] = ['image', 'educationImage', 'expertiseImage'];

export interface CardRow {
	icon: string;
	titleEn: string;
	titleBn: string;
	textEn: string;
	textBn: string;
}

export interface AboutForm {
	titleEn: string;
	titleBn: string;
	/** Paragraphs are separated by a blank line. */
	introEn: string;
	introBn: string;
	educationHeadingEn: string;
	educationHeadingBn: string;
	educationIntroEn: string;
	educationIntroBn: string;
	/** One item per line (the Bangla line at the same place translates the English line). */
	educationItemsEn: string;
	educationItemsBn: string;
	expertiseHeadingEn: string;
	expertiseHeadingBn: string;
	expertiseIntroEn: string;
	expertiseIntroBn: string;
	expertiseItemsEn: string;
	expertiseItemsBn: string;
	whyHeadingEn: string;
	whyHeadingBn: string;
	cards: CardRow[];
	approachHeadingEn: string;
	approachHeadingBn: string;
	approachEn: string;
	approachBn: string;
	placesHeadingEn: string;
	placesHeadingBn: string;
	placesIntroEn: string;
	placesIntroBn: string;
	onlineTitleEn: string;
	onlineTitleBn: string;
	onlineLineEn: string;
	onlineLineBn: string;
}

export type AboutErrors = Record<string, string>;

export const emptyCard = (icon = 'hand-heart'): CardRow => ({ icon, titleEn: '', titleBn: '', textEn: '', textBn: '' });

export const emptyAboutForm = (): AboutForm => ({
	titleEn: '', titleBn: '', introEn: '', introBn: '',
	educationHeadingEn: '', educationHeadingBn: '', educationIntroEn: '', educationIntroBn: '', educationItemsEn: '', educationItemsBn: '',
	expertiseHeadingEn: '', expertiseHeadingBn: '', expertiseIntroEn: '', expertiseIntroBn: '', expertiseItemsEn: '', expertiseItemsBn: '',
	whyHeadingEn: '', whyHeadingBn: '', cards: [],
	approachHeadingEn: '', approachHeadingBn: '', approachEn: '', approachBn: '',
	placesHeadingEn: '', placesHeadingBn: '', placesIntroEn: '', placesIntroBn: '', onlineTitleEn: '', onlineTitleBn: '', onlineLineEn: '', onlineLineBn: '',
});

const rawLines = (value: string): string[] => value.split(/\r?\n/).map((line) => line.trim());
const countOf = (text: string) => rawLines(text).filter(Boolean).length;
const joined = (items: readonly Bilingual[], key: 'en' | 'bn'): string => items.map((item) => (item[key] ?? '').trim()).join('\n');
const pair = (en: string, bn: string): Bilingual => ({ en: en.trim(), bn: bn.trim() });
const pairs = (en: string, bn: string): Bilingual[] => {
	const bangla = rawLines(bn);
	return rawLines(en).map((line, index) => ({ en: line, bn: bangla[index] ?? '' })).filter((item) => item.en !== '');
};

export function formFromAbout(record: AboutRecord): AboutForm {
	return {
		titleEn: record.pageTitle.en, titleBn: record.pageTitle.bn,
		introEn: record.introduction.en, introBn: record.introduction.bn,
		educationHeadingEn: record.educationHeading.en, educationHeadingBn: record.educationHeading.bn,
		educationIntroEn: record.educationIntro.en, educationIntroBn: record.educationIntro.bn,
		educationItemsEn: joined(record.qualifications, 'en'), educationItemsBn: joined(record.qualifications, 'bn'),
		expertiseHeadingEn: record.expertiseHeading.en, expertiseHeadingBn: record.expertiseHeading.bn,
		expertiseIntroEn: record.expertiseIntro.en, expertiseIntroBn: record.expertiseIntro.bn,
		expertiseItemsEn: joined(record.expertiseItems, 'en'), expertiseItemsBn: joined(record.expertiseItems, 'bn'),
		whyHeadingEn: record.whyHeading.en, whyHeadingBn: record.whyHeading.bn,
		cards: [...record.whyCards].sort((a, b) => a.sortOrder - b.sortOrder).map((card) => ({ icon: card.icon, titleEn: card.title.en, titleBn: card.title.bn, textEn: card.text.en, textBn: card.text.bn })),
		approachHeadingEn: record.treatmentHeading.en, approachHeadingBn: record.treatmentHeading.bn,
		approachEn: record.treatmentBody.en, approachBn: record.treatmentBody.bn,
		placesHeadingEn: record.placesHeading.en, placesHeadingBn: record.placesHeading.bn,
		placesIntroEn: record.placesIntro.en, placesIntroBn: record.placesIntro.bn,
		onlineTitleEn: record.onlineCardTitle.en, onlineTitleBn: record.onlineCardTitle.bn,
		onlineLineEn: record.onlineCardLine.en, onlineLineBn: record.onlineCardLine.bn,
	};
}

/** What is sent for each part of the page. */
const PART: Record<AboutSection, (form: AboutForm) => AboutChanges> = {
	hero: (f) => ({ pageTitle: pair(f.titleEn, f.titleBn), introduction: pair(f.introEn, f.introBn) }),
	education: (f) => ({ educationHeading: pair(f.educationHeadingEn, f.educationHeadingBn), educationIntro: pair(f.educationIntroEn, f.educationIntroBn), qualifications: pairs(f.educationItemsEn, f.educationItemsBn) }),
	expertise: (f) => ({ expertiseHeading: pair(f.expertiseHeadingEn, f.expertiseHeadingBn), expertiseIntro: pair(f.expertiseIntroEn, f.expertiseIntroBn), expertiseItems: pairs(f.expertiseItemsEn, f.expertiseItemsBn) }),
	whyChoose: (f) => ({ whyHeading: pair(f.whyHeadingEn, f.whyHeadingBn), whyCards: f.cards.map((card): AboutCard => ({ icon: card.icon, title: pair(card.titleEn, card.titleBn), text: pair(card.textEn, card.textBn) })) }),
	approach: (f) => ({ treatmentHeading: pair(f.approachHeadingEn, f.approachHeadingBn), treatmentBody: pair(f.approachEn, f.approachBn) }),
	chambers: (f) => ({ placesHeading: pair(f.placesHeadingEn, f.placesHeadingBn), placesIntro: pair(f.placesIntroEn, f.placesIntroBn), onlineCardTitle: pair(f.onlineTitleEn, f.onlineTitleBn), onlineCardLine: pair(f.onlineLineEn, f.onlineLineBn) }),
};

/** What is wrong with one part of the form, by field. Empty when it is fine. */
export function validateAbout(section: AboutSection, form: AboutForm): AboutErrors {
	const errors: AboutErrors = {};
	const need = (key: string, value: string, message: string) => {
		if (!value.trim()) errors[key] = message;
	};
	const more = (key: string, en: string, bn: string) => {
		if (countOf(bn) > countOf(en)) errors[key] = 'There are more Bangla lines than English lines. Each Bangla line translates the English line at the same place.';
	};
	if (section === 'hero') {
		need('titleEn', form.titleEn, 'Enter the page title.');
		need('introEn', form.introEn, 'Write the introduction.');
	}
	if (section === 'education') {
		need('educationHeadingEn', form.educationHeadingEn, 'Enter the heading.');
		need('educationIntroEn', form.educationIntroEn, 'Write the introduction.');
		if (countOf(form.educationItemsEn) === 0) errors.educationItemsEn = 'Add at least one item.';
		more('educationItemsBn', form.educationItemsEn, form.educationItemsBn);
	}
	if (section === 'expertise') {
		need('expertiseHeadingEn', form.expertiseHeadingEn, 'Enter the heading.');
		need('expertiseIntroEn', form.expertiseIntroEn, 'Write the introduction.');
		if (countOf(form.expertiseItemsEn) === 0) errors.expertiseItemsEn = 'Add at least one item.';
		more('expertiseItemsBn', form.expertiseItemsEn, form.expertiseItemsBn);
	}
	if (section === 'whyChoose') {
		need('whyHeadingEn', form.whyHeadingEn, 'Enter the heading.');
		if (form.cards.length === 0) errors.cards = 'Add at least one card.';
		form.cards.forEach((card, index) => {
			if (!card.titleEn.trim() || !card.textEn.trim()) errors[`card.${index}`] = 'Fill in the title and the text of the card (in English).';
		});
	}
	if (section === 'approach') {
		need('approachHeadingEn', form.approachHeadingEn, 'Enter the heading.');
		need('approachEn', form.approachEn, 'Write the treatment approach.');
	}
	if (section === 'chambers') {
		need('placesHeadingEn', form.placesHeadingEn, 'Enter the heading.');
		need('placesIntroEn', form.placesIntroEn, 'Write the introduction.');
		need('onlineTitleEn', form.onlineTitleEn, 'Enter the title of the online card.');
	}
	return errors;
}

/** Only what the person changed in one part (a text sent is sent in both languages). */
export function changesFor(section: AboutSection, loaded: AboutRecord, form: AboutForm): AboutChanges {
	const now = PART[section](form);
	const before = PART[section](formFromAbout(loaded));
	const changes: AboutChanges = {};
	for (const key of Object.keys(now) as (keyof AboutText)[]) {
		if (JSON.stringify(now[key]) !== JSON.stringify(before[key])) (changes as Record<string, unknown>)[key] = now[key];
	}
	return changes;
}

/** Everything at once: the first time the page is saved. */
export function fullText(form: AboutForm): AboutText {
	return Object.assign({}, ...(Object.keys(PART) as AboutSection[]).map((section) => PART[section](form))) as AboutText;
}

export const SECTION_KEYS = ABOUT_SECTIONS.map((item) => item.key);

export function aboutProblemText(status: number, said: string): string {
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change the About page.';
	if (status === 0) return 'The server cannot be reached. Please check your connection and try again.';
	return said || 'Something went wrong. Please try again.';
}
