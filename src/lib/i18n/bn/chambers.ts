import type { Chamber } from '../../chambers/content';

/** Bangla names and addresses of the chambers, by chamber id. Fees keep their currency sign. */
export const CHAMBERS_BN: Record<string, Pick<Chamber, 'name' | 'address'>> = {
	'popular-clinic': { name: 'পপুলার ক্লিনিক', address: '১২০ মার্কেট স্ট্রিট, সান ফ্রান্সিসকো, ক্যালিফোর্নিয়া' },
	'city-care': { name: 'সিটি কেয়ার চেম্বার', address: '৪৫ মিশন রোড, ওকল্যান্ড, ক্যালিফোর্নিয়া' },
};
