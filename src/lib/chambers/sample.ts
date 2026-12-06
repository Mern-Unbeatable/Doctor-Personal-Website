import type { ChamberRecord } from '../api/backend';
import type { Chamber } from './content';
import { toChamber } from './convert';

/**
 * Two chambers as the backend gives them (the ones the website used to ship with), for tests. Nothing in the website uses them.
 */
export const SAMPLE_CHAMBERS: ChamberRecord[] = [
	{
		id: 'popular-clinic',
		doctorId: 'doctor-1',
		name: { en: 'Popular Clinic', bn: 'পপুলার ক্লিনিক' },
		address: { en: '120 Market Street, San Francisco, CA', bn: '১২০ মার্কেট স্ট্রিট, সান ফ্রান্সিসকো, ক্যালিফোর্নিয়া' },
		offlineFeeText: '800',
		openDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
		openDaysText: 'Mon, Tue, Wed, Thu, Fri',
		opensAt: '11:00',
		closesAt: '19:00',
		opensAtText: '11:00 AM',
		closesAtText: '07:00 PM',
		imageUrl: null,
		imageAlt: null,
		hasBangla: true,
		sortOrder: 0,
		createdAt: '2026-12-01T00:00:00.000Z',
		updatedAt: '2026-12-01T00:00:00.000Z',
	},
	{
		id: 'city-care',
		doctorId: 'doctor-1',
		name: { en: 'City Care Chamber', bn: 'সিটি কেয়ার চেম্বার' },
		address: { en: '45 Mission Road, Oakland, CA', bn: '৪৫ মিশন রোড, ওকল্যান্ড, ক্যালিফোর্নিয়া' },
		offlineFeeText: '1000',
		openDays: ['SUNDAY', 'SATURDAY'],
		openDaysText: 'Sun, Sat',
		opensAt: '10:00',
		closesAt: '14:00',
		opensAtText: '10:00 AM',
		closesAtText: '02:00 PM',
		imageUrl: null,
		imageAlt: null,
		hasBangla: true,
		sortOrder: 1,
		createdAt: '2026-12-01T00:00:00.000Z',
		updatedAt: '2026-12-01T00:00:00.000Z',
	},
];

/** The same two, as the pages use them (English). */
export const CHAMBERS: readonly Chamber[] = SAMPLE_CHAMBERS.map((record) => toChamber(record, 'en'));
