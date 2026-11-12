import { PACKAGE_CATEGORIES, type PackageCategory } from './content';

/**
 * Which option a key moves the Offline | Online toggle to, or null when the key does nothing.
 * Arrow keys move to the neighbour (and stop at the ends), Home and End jump to the first and last.
 */
export function nextCategory(current: PackageCategory, key: string): PackageCategory | null {
	const last = PACKAGE_CATEGORIES.length - 1;
	const index = PACKAGE_CATEGORIES.indexOf(current);
	const target = key === 'ArrowRight' || key === 'ArrowDown' ? index + 1 : key === 'ArrowLeft' || key === 'ArrowUp' ? index - 1 : key === 'Home' ? 0 : key === 'End' ? last : null;
	if (target === null) return null;
	return PACKAGE_CATEGORIES[Math.min(Math.max(target, 0), last)] ?? null;
}
