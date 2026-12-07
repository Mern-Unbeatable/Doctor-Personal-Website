import type { Bilingual, ServiceBody, ServiceChanges, ServicePictures, ServiceRecord } from '../api/backend';

/** The dashboard form for a service and its checks. The backend keeps every text in English and Bangla. */

export interface ServiceForm {
	nameEn: string;
	nameBn: string;
	/** Paragraphs are separated by a blank line. */
	introEn: string;
	introBn: string;
	/** One item per line (the Bangla line at the same place translates the English line). */
	includedEn: string;
	includedBn: string;
	audienceEn: string;
	audienceBn: string;
	approachEn: string;
	approachBn: string;
	whyHeadingEn: string;
	whyHeadingBn: string;
	whyEn: string;
	whyBn: string;
}

export type ServiceFormErrors = Partial<Record<'nameEn' | 'introEn' | 'includedEn' | 'includedBn' | 'audienceBn' | 'approachEn' | 'whyHeadingEn' | 'whyBn' | 'pictures', string>>;

export const emptyServiceForm = (): ServiceForm => ({
	nameEn: '', nameBn: '', introEn: '', introBn: '', includedEn: '', includedBn: '', audienceEn: '', audienceBn: '', approachEn: '', approachBn: '', whyHeadingEn: '', whyHeadingBn: '', whyEn: '', whyBn: '',
});

const rawLines = (value: string): string[] => value.split(/\r?\n/).map((line) => line.trim());
const joined = (items: readonly Bilingual[], key: 'en' | 'bn'): string => items.map((item) => (item[key] ?? '').trim()).join('\n');

export function formFromService(record: ServiceRecord): ServiceForm {
	return {
		nameEn: record.name.en,
		nameBn: record.name.bn,
		introEn: record.introduction.en,
		introBn: record.introduction.bn,
		includedEn: joined(record.includedItems, 'en'),
		includedBn: joined(record.includedItems, 'bn'),
		audienceEn: joined(record.audienceItems, 'en'),
		audienceBn: joined(record.audienceItems, 'bn'),
		approachEn: record.consultationApproachFull.en,
		approachBn: record.consultationApproachFull.bn,
		whyHeadingEn: record.whyHeading.en,
		whyHeadingBn: record.whyHeading.bn,
		whyEn: joined(record.whyItems, 'en'),
		whyBn: joined(record.whyItems, 'bn'),
	};
}

/** The English lines with the Bangla line at the same place. */
const pairs = (en: string, bn: string): Bilingual[] => {
	const bangla = rawLines(bn);
	return rawLines(en).map((line, index) => ({ en: line, bn: bangla[index] ?? '' })).filter((pair) => pair.en !== '');
};

const pair = (en: string, bn: string): Bilingual => ({ en: en.trim(), bn: bn.trim() });
const countOf = (text: string) => rawLines(text).filter(Boolean).length;

/** What is wrong with the form, by field. A new service also needs its three pictures. */
export function validateServiceForm(form: ServiceForm, pictures: { creating: boolean; has: { image: boolean; audienceImage: boolean; whyImage: boolean } }): ServiceFormErrors {
	const errors: ServiceFormErrors = {};
	if (!form.nameEn.trim()) errors.nameEn = 'Enter the service name.';
	if (!form.introEn.trim()) errors.introEn = 'Write the introduction.';
	if (countOf(form.includedEn) === 0) errors.includedEn = 'Add at least one item.';
	if (!form.approachEn.trim()) errors.approachEn = 'Write the consultation approach.';
	if (!form.whyHeadingEn.trim()) errors.whyHeadingEn = 'Enter the heading.';
	const more = (en: string, bn: string) => countOf(bn) > countOf(en);
	if (more(form.includedEn, form.includedBn)) errors.includedBn = 'There are more Bangla lines than English lines. Each Bangla line translates the English line at the same place.';
	if (more(form.audienceEn, form.audienceBn)) errors.audienceBn = 'There are more Bangla lines than English lines. Each Bangla line translates the English line at the same place.';
	if (more(form.whyEn, form.whyBn)) errors.whyBn = 'There are more Bangla lines than English lines. Each Bangla line translates the English line at the same place.';
	if (pictures.creating && !(pictures.has.image && pictures.has.audienceImage && pictures.has.whyImage)) errors.pictures = 'Add all three pictures: the main picture, the one beside "Who this service is for" and the one beside "Why choose".';
	return errors;
}

export function bodyFromForm(form: ServiceForm): ServiceBody {
	return {
		name: pair(form.nameEn, form.nameBn),
		introduction: pair(form.introEn, form.introBn),
		includedItems: pairs(form.includedEn, form.includedBn),
		audienceItems: pairs(form.audienceEn, form.audienceBn),
		consultationApproach: pair(form.approachEn, form.approachBn),
		whyHeading: pair(form.whyHeadingEn, form.whyHeadingBn),
		whyItems: pairs(form.whyEn, form.whyBn),
	};
}

/** Only what the person changed (a text sent is sent in both languages). */
export function changesFromForm(loaded: ServiceRecord, form: ServiceForm): ServiceChanges {
	const before = bodyFromForm(formFromService(loaded));
	const now = bodyFromForm(form);
	const changes: ServiceChanges = {};
	for (const key of Object.keys(now) as (keyof ServiceBody)[]) {
		if (JSON.stringify(now[key]) !== JSON.stringify(before[key])) (changes as Record<string, unknown>)[key] = now[key];
	}
	return changes;
}

export const hasPictures = (pictures: ServicePictures): boolean => Boolean(pictures.image || pictures.audienceImage || pictures.whyImage);

export function serviceProblemText(status: number, said: string): string {
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change the services.';
	if (status === 404) return 'This service no longer exists. The list will be refreshed.';
	if (status === 0) return 'The server cannot be reached. Please check your connection and try again.';
	return said || 'Something went wrong. Please try again.';
}
