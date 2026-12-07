import type { APIRoute } from 'astro';
import Anthropic from '@anthropic-ai/sdk';
import { createRateLimiter } from '../../../lib/auth/session';
import { getChambers } from '../../../lib/chambers/backend';
import { getFaqItems } from '../../../lib/faq/backend';
import { getFeePlans } from '../../../lib/fees/backend';
import { getClinic } from '../../../lib/settings/backend';
import { getServiceDetails } from '../../../lib/services-page/backend';
import { buildSystemPrompt, cleanConversation, PUBLIC_COLLECTIONS, type PublicCollection } from '../../../lib/chat/knowledge';
import { readFresh } from '../../../lib/store/server';
import { SITE_BRAND } from '../../../lib/site/nav';
import { jsonError, MAX_PUBLIC_BODY, readJson } from '../../../lib/store/http';

export const prerender = false;

/**
 * The assistant in the doctor dashboard (the doctor only, not compounders; the sign-in check is in the middleware and
 * below). The browser sends the chat so far; the answer comes from Claude, which only sees the public website content.
 * Needs ANTHROPIC_API_KEY on the server; without it the chat says it is not set up.
 */

const MODEL = 'claude-opus-5-5';
// Each visitor: up to 20 messages in 10 minutes. Everyone together: up to 600 an hour, so the bill has a ceiling.
const perVisitor = ((globalThis as { __chatVisitor?: ReturnType<typeof createRateLimiter> }).__chatVisitor ??= createRateLimiter(20, 10 * 60 * 1000));
const overall = ((globalThis as { __chatOverall?: ReturnType<typeof createRateLimiter> }).__chatOverall ??= createRateLimiter(600, 60 * 60 * 1000));

const reply = (body: Record<string, unknown>, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

// The site content changes only when the doctor saves something, so it is read again at most once a minute.
let cached: { at: number; prompt: string } | null = null;
async function systemPrompt(): Promise<string> {
	if (cached && Date.now() - cached.at < 60_000) return cached.prompt;
	const content: Partial<Record<PublicCollection, unknown>> = {};
	for (const name of PUBLIC_COLLECTIONS) {
		try {
			// The FAQ is kept by the backend, the rest on this website.
			content[name] = name === 'faq' ? await getFaqItems('en') : name === 'chambers' ? await getChambers('en') : name === 'fees' ? await getFeePlans('en') : name === 'clinic' ? await getClinic('en') : name === 'services' ? await getServiceDetails('en') : await readFresh(name);
		} catch {
			/* a collection that cannot be read is simply left out */
		}
	}
	const prompt = buildSystemPrompt({ doctorName: SITE_BRAND, content });
	cached = { at: Date.now(), prompt };
	return prompt;
}

let client: Anthropic | null = null;

export const POST: APIRoute = async ({ request, clientAddress, locals }) => {
	if (locals.user?.role !== 'admin') return jsonError(403, 'You do not have access to this.');
	// Only the site's own chat window sends this header; another site cannot send it without asking first.
	if (request.headers.get('x-requested-with') !== 'site-chat') return jsonError(400, 'Bad request.');

	const apiKey = process.env.ANTHROPIC_API_KEY ?? import.meta.env.ANTHROPIC_API_KEY;
	if (!apiKey) return reply({ error: 'not-configured' }, 503);

	let visitor = 'unknown';
	try {
		visitor = clientAddress;
	} catch {
		/* no client address available */
	}
	if (perVisitor.isBlocked(visitor) || overall.isBlocked('all')) return reply({ error: 'busy' }, 429);

	const body = (await readJson(request, MAX_PUBLIC_BODY)) as { messages?: unknown } | undefined;
	const messages = cleanConversation(body?.messages);
	if (!messages) return jsonError(400, 'Bad request.');

	perVisitor.fail(visitor);
	overall.fail('all');

	try {
		client ??= new Anthropic({ apiKey, timeout: 30_000, maxRetries: 1 });
		const response = await client.beta.messages.create({
			model: MODEL,
			max_tokens: 4096,
			betas: ['server-side-fallback-2026-07-01'],
			// If the model declines, the API retries the same request on a fallback model by itself.
			fallbacks: 'default',
			// Site questions and short drafts do not need deep thinking: low effort keeps replies quick and cheap.
			output_config: { effort: 'low' },
			system: [{ type: 'text', text: await systemPrompt(), cache_control: { type: 'ephemeral' } }],
			messages,
		});

		if (response.stop_reason === 'refusal') return reply({ error: 'refused' }, 200);
		const text = response.content
			.filter((block): block is Anthropic.Beta.BetaTextBlock => block.type === 'text')
			.map((block) => block.text)
			.join('\n')
			.trim();
		if (!text) return reply({ error: 'empty' }, 502);
		return reply({ reply: text });
	} catch (error) {
		if (error instanceof Anthropic.RateLimitError) return reply({ error: 'busy' }, 429);
		if (error instanceof Anthropic.AuthenticationError) {
			console.error('[chat] the ANTHROPIC_API_KEY was refused');
			return reply({ error: 'not-configured' }, 503);
		}
		if (error instanceof Anthropic.APIError) console.error(`[chat] Claude API error ${error.status}`);
		else console.error('[chat] request failed', (error as Error)?.message);
		return reply({ error: 'failed' }, 502);
	}
};
