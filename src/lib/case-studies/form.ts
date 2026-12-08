import type { CaseStudyBody, CaseStudyChanges, CaseStudyRecord } from '../api/backend';
import { sectionBody, sectionFields } from './convert';

/** One section in the dashboard form: the same boxes the page already had. */
export interface CaseSectionForm {
	headingEn: string;
	headingBn: string;
	bodyEn: string;
	moreEn: string;
	bodyBn: string;
	moreBn: string;
}

/** The case study form. Pictures are files beside this, not extra text fields. */
export interface CaseStudyForm {
	titleEn: string;
	titleBn: string;
	imageAlt: string;
	sections: CaseSectionForm[];
	planHeadingEn: string;
	planHeadingBn: string;
	planLeadEn: string;
	planLeadBn: string;
	planItemsEn: string;
	planItemsBn: string;
	planImageAlt: string;
	closing: CaseSectionForm[];
}

export type CaseStudyFormErrors = Partial<Record<'titleEn' | 'sections' | 'planHeadingEn' | 'image' | 'planImage', string>>;

const emptySection = (): CaseSectionForm => ({ headingEn: '', headingBn: '', bodyEn: '', moreEn: '', bodyBn: '', moreBn: '' });

export const emptyCaseStudyForm = (): CaseStudyForm => ({
	titleEn: '',
	titleBn: '',
	imageAlt: '',
	sections: [emptySection()],
	planHeadingEn: '',
	planHeadingBn: '',
	planLeadEn: '',
	planLeadBn: '',
	planItemsEn: '',
	planItemsBn: '',
	planImageAlt: '',
	closing: [],
});

const lines = (text: string): string[] => text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

const sectionFromRecord = (section: CaseStudyRecord['sections'][number]): CaseSectionForm => {
	const fields = sectionFields(section);
	return { headingEn: fields.heading.en ?? '', headingBn: fields.heading.bn ?? '', bodyEn: fields.body, moreEn: fields.more, bodyBn: fields.bodyBn, moreBn: fields.moreBn };
};

export function formFromCaseStudy(record: CaseStudyRecord): CaseStudyForm {
	return {
		titleEn: record.title.en ?? '',
		titleBn: record.title.bn ?? '',
		imageAlt: record.imageAlt ?? '',
		sections: record.sections.length > 0 ? [...record.sections].sort((a, b) => a.sortOrder - b.sortOrder).map(sectionFromRecord) : [emptySection()],
		planHeadingEn: record.treatmentHeading.en ?? '',
		planHeadingBn: record.treatmentHeading.bn ?? '',
		planLeadEn: record.treatmentLead.en ?? '',
		planLeadBn: record.treatmentLead.bn ?? '',
		planItemsEn: record.treatmentItems.map((item) => item.en).filter(Boolean).join('\n'),
		planItemsBn: record.treatmentItems.map((item) => item.bn).filter(Boolean).join('\n'),
		planImageAlt: record.treatmentImageAlt ?? '',
		closing: [...record.closingSections].sort((a, b) => a.sortOrder - b.sortOrder).map(sectionFromRecord),
	};
}

export function validateCaseStudyForm(form: CaseStudyForm, pictures: { image?: File | null; treatmentImage?: File | null }, hasSavedImages: boolean): CaseStudyFormErrors {
	const errors: CaseStudyFormErrors = {};
	if (!form.titleEn.trim()) errors.titleEn = 'Please write the title in English.';
	if (form.sections.length === 0 || form.sections.some((section) => !section.headingEn.trim() || !section.bodyEn.trim())) errors.sections = 'Each section needs an English heading and text.';
	if (!form.planHeadingEn.trim()) errors.planHeadingEn = 'Please write the treatment plan heading.';
	if (!hasSavedImages && !pictures.image) errors.image = 'Please choose the main picture.';
	if (!hasSavedImages && !pictures.treatmentImage) errors.planImage = 'Please choose the treatment plan picture.';
	return errors;
}

function items(en: string, bn: string): { en: string; bn: string }[] {
	const english = lines(en);
	const bangla = lines(bn);
	const count = Math.max(english.length, bangla.length);
	return Array.from({ length: count }, (_, index) => ({ en: english[index] ?? '', bn: bangla[index] ?? '' }));
}

export function bodyFromForm(form: CaseStudyForm): CaseStudyBody {
	return {
		title: { en: form.titleEn.trim(), bn: form.titleBn.trim() },
		imageAlt: form.imageAlt.trim() || null,
		sections: form.sections.map((section) => sectionBody(section.headingEn, section.headingBn, section.bodyEn, section.moreEn, section.bodyBn, section.moreBn)),
		treatmentHeading: { en: form.planHeadingEn.trim(), bn: form.planHeadingBn.trim() },
		treatmentLead: { en: form.planLeadEn.trim(), bn: form.planLeadBn.trim() },
		treatmentItems: items(form.planItemsEn, form.planItemsBn),
		treatmentImageAlt: form.planImageAlt.trim() || null,
		closingSections: form.closing.map((section) => sectionBody(section.headingEn, section.headingBn, section.bodyEn, section.moreEn, section.bodyBn, section.moreBn)),
	};
}

/** Only the text that differs. Pictures are sent on their own. */
export function changesFromForm(record: CaseStudyRecord, form: CaseStudyForm): CaseStudyChanges {
	const next = bodyFromForm(form);
	const changes: CaseStudyChanges = {};
	if (next.title.en !== (record.title.en ?? '') || next.title.bn !== (record.title.bn ?? '')) changes.title = next.title;
	if ((next.imageAlt ?? '') !== (record.imageAlt ?? '')) changes.imageAlt = next.imageAlt;
	if (JSON.stringify(next.sections) !== JSON.stringify(record.sections.map((section) => ({ heading: section.heading, body: section.body })))) changes.sections = next.sections;
	if (next.treatmentHeading.en !== (record.treatmentHeading.en ?? '') || next.treatmentHeading.bn !== (record.treatmentHeading.bn ?? '')) changes.treatmentHeading = next.treatmentHeading;
	if (next.treatmentLead.en !== (record.treatmentLead.en ?? '') || next.treatmentLead.bn !== (record.treatmentLead.bn ?? '')) changes.treatmentLead = next.treatmentLead;
	if (JSON.stringify(next.treatmentItems) !== JSON.stringify(record.treatmentItems)) changes.treatmentItems = next.treatmentItems;
	if ((next.treatmentImageAlt ?? '') !== (record.treatmentImageAlt ?? '')) changes.treatmentImageAlt = next.treatmentImageAlt;
	if (JSON.stringify(next.closingSections) !== JSON.stringify(record.closingSections.map((section) => ({ heading: section.heading, body: section.body })))) changes.closingSections = next.closingSections;
	return changes;
}

export function caseStudyProblemText(status: number, said: string): string {
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change case studies.';
	if (status === 404) return 'This case study no longer exists. The list will be refreshed.';
	if (status === 0) return 'The server cannot be reached. Please check your connection and try again.';
	return said || 'Something went wrong. Please try again.';
}
