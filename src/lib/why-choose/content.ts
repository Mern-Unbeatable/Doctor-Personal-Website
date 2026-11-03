/** Figma “Why Choose Me” section - copy + feature cards. */

export const WHY_CHOOSE_HEADING = 'Why Choose Me';

/** Two-line Figma caption (exact break after “accuracy,”). */
export const WHY_CHOOSE_CAPTION = {
	line1: 'Trusted medical care focused on accuracy,',
	line2: 'compassion, and long-term health.',
} as const;

/** Lucide icon names used by WhyChooseIcon.svelte */
export type WhyChooseIconId = 'hand-heart' | 'shield-user' | 'navigation-2' | 'handshake';

export const WHY_CHOOSE_FEATURES = [
	{
		id: 'patient-focused',
		icon: 'hand-heart' as WhyChooseIconId,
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
		icon: 'navigation-2' as WhyChooseIconId,
		title: 'Clear Guidance',
		body: 'Medical conditions and treatment options are explained in a simple, clear, and understandable way.',
	},
	{
		id: 'compassionate-care',
		icon: 'handshake' as WhyChooseIconId,
		title: 'Compassionate Care',
		body: 'Patients are treated with respect, empathy, and genuine concern for their long-term well-being.',
	},
] as const;

export const WHY_CHOOSE_LAYOUT = {
	sectionId: 'why-choose',
	headingId: 'why-choose-heading',
} as const;
