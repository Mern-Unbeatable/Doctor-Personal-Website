/** Shared Tailwind class strings - no custom CSS components. */
export const SITE_CONTAINER =
	'mx-auto w-full max-w-360 px-[clamp(1rem,4vw,2rem)]';

/**
 * Every section heading on the site (Why Choose Me, Fees, FAQ, ...): 44px bold on a wide screen, scaling down to 30px,
 * with 1.1 line height. One size everywhere, in English and in Bangla. The colour is added where it is used.
 */
export const SECTION_HEADING = 'm-0 font-display text-[clamp(1.85rem,3.8vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.03em]';

/** Shared text-field styling for forms on the feature (teal) panel: thin light outline, no fill. */
export const FORM_FIELD_CLASS =
	'w-full rounded-[0.625rem] border border-white/90 bg-transparent px-4 py-3 font-body text-[0.9375rem] font-normal text-white outline-none placeholder:text-white/80 transition focus:border-white focus:bg-white/5';
