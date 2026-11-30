/** Figma “Why Choose Me” section - copy + feature cards. */

export const WHY_CHOOSE_HEADING = 'Why Choose Me';

/** Two-line Figma caption (exact break after “accuracy,”). */
export const WHY_CHOOSE_CAPTION = {
	line1: 'Trusted medical care focused on accuracy,',
	line2: 'compassion, and long-term health.',
} as const;

/** The Lucide icons a "Why choose me" card can have (drawn by WhyChooseIcon.svelte). The first four are the original ones. */
export const WHY_CHOOSE_ICON_LIST = [
	{ value: 'hand-heart', label: 'Hand and heart' },
	{ value: 'shield-user', label: 'Shield' },
	{ value: 'navigation-2', label: 'Arrow' },
	{ value: 'handshake', label: 'Handshake' },
	{ value: 'heart-handshake', label: 'Heart handshake' },
	{ value: 'heart-pulse', label: 'Heartbeat' },
	{ value: 'activity', label: 'Pulse line' },
	{ value: 'stethoscope', label: 'Stethoscope' },
	{ value: 'shield-check', label: 'Shield with tick' },
	{ value: 'badge-check', label: 'Badge with tick' },
	{ value: 'award', label: 'Award' },
	{ value: 'star', label: 'Star' },
	{ value: 'thumbs-up', label: 'Thumbs up' },
	{ value: 'user-check', label: 'Person with tick' },
	{ value: 'users', label: 'People' },
	{ value: 'hand-helping', label: 'Helping hand' },
	{ value: 'clock', label: 'Clock' },
	{ value: 'calendar-check', label: 'Calendar' },
	{ value: 'clipboard-check', label: 'Checklist' },
	{ value: 'message-circle', label: 'Chat' },
	{ value: 'phone', label: 'Phone' },
	{ value: 'video', label: 'Video call' },
	{ value: 'house', label: 'Home' },
	{ value: 'map-pin', label: 'Location' },
	{ value: 'hospital', label: 'Hospital' },
	{ value: 'ambulance', label: 'Ambulance' },
	{ value: 'brain', label: 'Brain' },
	{ value: 'microscope', label: 'Microscope' },
	{ value: 'pill', label: 'Pill' },
	{ value: 'syringe', label: 'Syringe' },
	{ value: 'thermometer', label: 'Thermometer' },
	{ value: 'baby', label: 'Baby' },
	{ value: 'bone', label: 'Bone' },
	{ value: 'eye', label: 'Eye' },
	{ value: 'ear', label: 'Ear' },
	{ value: 'lightbulb', label: 'Light bulb' },
	{ value: 'graduation-cap', label: 'Graduation cap' },
	{ value: 'book-open', label: 'Book' },
	{ value: 'leaf', label: 'Leaf' },
	{ value: 'sparkles', label: 'Sparkles' },
	{ value: 'target', label: 'Target' },
	{ value: 'heart', label: 'Heart' },
	{ value: 'shield-plus', label: 'Shield with plus' },
	{ value: 'circle-check', label: 'Tick' },
	{ value: 'lock', label: 'Lock' },
	{ value: 'globe', label: 'Globe' },
	{ value: 'apple', label: 'Apple' },
	{ value: 'dumbbell', label: 'Dumbbell' },
] as const;

export type WhyChooseIconId = (typeof WHY_CHOOSE_ICON_LIST)[number]['value'];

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
