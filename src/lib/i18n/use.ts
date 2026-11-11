import { getLocale } from './locale';
import { localize, type Loose } from './localize';

/**
 * The content of one module in the visitor's language. English returns the module as it is.
 *
 *   import * as base from '../../lib/hero/content';
 *   import { heroBn } from '../../lib/i18n/bn/home';
 *   const { HERO_TITLE } = content(Astro, base, heroBn);
 */
export function content<T extends object>(astro: { locals?: { locale?: unknown } }, base: T, bangla?: Loose<NoInfer<T>>): T {
	return localize(getLocale(astro), base, bangla);
}
