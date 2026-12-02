import type { APIRoute } from 'astro';
import { slotAvailability } from '../../../lib/store/admin-api';
import { json } from '../../../lib/store/http';

export const prerender = false;

/**
 * GET /api/booking/slots?chamber=<id or online>&date=YYYY-MM-DD
 * Which appointment times of that day are taken, and whether the day is full. Public (the booking page uses it); it
 * gives only times, never a name or a phone number. What is free changes with every booking, so it is never cached.
 */
export const GET: APIRoute = async ({ url }) => json(await slotAvailability(url.searchParams.get('chamber') ?? '', url.searchParams.get('date') ?? ''));
