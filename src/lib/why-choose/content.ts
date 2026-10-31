/** Figma “Why Choose Me” section — copy + feature cards. */

export const WHY_CHOOSE_HEADING = 'Why Choose Me';

/** Two-line Figma caption (exact break after “accuracy,”). */
export const WHY_CHOOSE_CAPTION = {
	line1: 'Trusted medical care focused on accuracy,',
	line2: 'compassion, and long-term health.',
} as const;

export type WhyChooseIconId = 'heart-hand' | 'shield-user' | 'guidance' | 'care-cross';

export const WHY_CHOOSE_FEATURES = [
	{
		id: 'patient-focused',
		icon: 'heart-hand' as WhyChooseIconId,
		title: 'Patient-Focused Care',
		body: 'Every patient receives personalized attention with treatment plans tailored to their specific health needs.',
	},
	{
		id: 'clinical-accuracy',
		icon: 'shield-user' as WhyChooseIconId,
		title: 'Clinical Accuracy',
		body: 'All diagnoses and treatments follow modern medical guidelines and proven clinical practices.',
	},
	{
		id: 'clear-guidance',
		icon: 'guidance' as WhyChooseIconId,
		title: 'Clear Guidance',
		body: 'Medical conditions and treatment options are explained in a simple, clear, and understandable way.',
	},
	{
		id: 'compassionate-care',
		icon: 'care-cross' as WhyChooseIconId,
		title: 'Compassionate Care',
		body: 'Patients are treated with respect, empathy, and genuine concern for their long-term well-being.',
	},
] as const;

export const WHY_CHOOSE_LAYOUT = {
	sectionId: 'why-choose',
	headingId: 'why-choose-heading',
} as const;
