<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { createMutation } from '@tanstack/svelte-query';
	import { isApiError } from '../../lib/api/client';
	import { askAssistant } from '../../lib/api/endpoints';
	import { getQueryClient } from '../../lib/api/query-client';
	import type { ChatText } from '../../lib/chat/text';
	import { MAX_MESSAGE_CHARS } from '../../lib/chat/knowledge';

	interface Props {
		text: ChatText;
		/** '' on English pages, '/bn' on Bangla pages, so links in answers stay in the same language. */
		pathPrefix: string;
		avatar: string;
		/** Where the questions go. */
		endpoint?: string;
	}

	let { text, pathPrefix, avatar, endpoint = '/api/admin/chat' }: Props = $props();

	type Turn = { role: 'user' | 'assistant'; content: string };
	type ErrorKey = keyof ChatText['errors'];

	const STORE_KEY = 'dashboard-assistant';
	let open = $state(false);
	let turns = $state<Turn[]>([]);
	let draft = $state('');
	let sending = $state(false);
	let error = $state<ErrorKey | null>(null);
	const ask = createMutation(() => ({ mutationFn: (messages: unknown) => askAssistant(endpoint, messages) }), () => getQueryClient());
	let list: HTMLElement | undefined = $state();
	let input: HTMLTextAreaElement | undefined = $state();
	let opener: HTMLElement | null = null;

	// The chat is kept for this browser tab, so it survives moving between pages and reloads.
	onMount(() => {
		try {
			const saved = JSON.parse(sessionStorage.getItem(STORE_KEY) ?? '[]');
			if (Array.isArray(saved)) turns = saved.filter((t) => (t?.role === 'user' || t?.role === 'assistant') && typeof t?.content === 'string');
		} catch {
			/* storage blocked: start empty */
		}
		const onOpen = (event: Event) => {
			opener = ((event as CustomEvent).detail?.opener as HTMLElement | undefined) ?? null;
			setOpen(true);
		};
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape' && open) setOpen(false);
		};
		window.addEventListener('assistant:open', onOpen);
		// The button was pressed before this window was ready: open now.
		if ('assistantPending' in document.documentElement.dataset) {
			delete document.documentElement.dataset.assistantPending;
			setOpen(true);
		}
		window.addEventListener('keydown', onKey);
		return () => {
			window.removeEventListener('assistant:open', onOpen);
			window.removeEventListener('keydown', onKey);
		};
	});

	function remember() {
		try {
			sessionStorage.setItem(STORE_KEY, JSON.stringify(turns));
		} catch {
			/* storage blocked: the chat just is not remembered */
		}
	}

	async function setOpen(value: boolean) {
		open = value;
		// The floating buttons read this to step aside on a phone, where the chat fills the screen.
		if (value) document.documentElement.dataset.assistantOpen = '';
		else delete document.documentElement.dataset.assistantOpen;
		if (value) {
			await tick();
			scrollDown();
			input?.focus();
		} else {
			opener?.focus();
		}
	}

	function scrollDown() {
		if (list) list.scrollTop = list.scrollHeight;
	}

	async function send(question: string) {
		const content = question.trim().slice(0, MAX_MESSAGE_CHARS);
		if (!content || sending) return;
		error = null;
		turns = [...turns, { role: 'user', content }];
		draft = '';
		remember();
		sending = true;
		await tick();
		scrollDown();
		try {
			const body = await ask.mutateAsync(turns);
			if (body.reply) {
				turns = [...turns, { role: 'assistant', content: body.reply }];
				remember();
			} else {
				error = 'failed';
			}
		} catch (failure) {
			if (isApiError(failure) && !failure.isNetworkError) {
				const key = failure.code as ErrorKey | undefined;
				error = key && key in text.errors ? key : 'failed';
			} else {
				error = navigator.onLine === false ? 'offline' : 'failed';
			}
		} finally {
			sending = false;
			await tick();
			scrollDown();
			input?.focus();
		}
	}

	function restart() {
		turns = [];
		error = null;
		remember();
		input?.focus();
	}

	function onKeydown(event: KeyboardEvent) {
		// Enter sends; Shift+Enter starts a new line.
		if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
			event.preventDefault();
			send(draft);
		}
	}

	// Site paths and web addresses in an answer become links; everything else stays plain text.
	const LINK = /(https?:\/\/[^\s)]+|\/(?:book-appointment|services|areas-of-expertise|faq|contact|about)(?:\/[\w-]+)*)/g;
	function pieces(content: string): { text: string; href?: string }[] {
		const out: { text: string; href?: string }[] = [];
		let last = 0;
		for (const match of content.matchAll(LINK)) {
			const at = match.index ?? 0;
			if (at > last) out.push({ text: content.slice(last, at) });
			const value = match[0].replace(/[.,;:!?]+$/, '');
			out.push({ text: text.pages[value] ?? value, href: value.startsWith('/') ? `${pathPrefix}${value}` : value });
			last = at + value.length;
		}
		if (last < content.length) out.push({ text: content.slice(last) });
		return out;
	}
</script>

<section
	data-assistant-panel
	data-open={open ? '' : undefined}
	aria-label={text.title}
	aria-hidden={!open}
	inert={!open}
	class={[
		'fixed z-60 flex flex-col overflow-hidden bg-surface text-ink transition duration-250 ease-[cubic-bezier(0.22,0.61,0.36,1)] motion-reduce:transition-none',
		'inset-0 sm:inset-auto sm:right-5 sm:bottom-24 sm:h-[min(37.5rem,calc(100dvh-8rem))] sm:w-96 sm:rounded-3xl sm:border sm:border-card-border/40 sm:shadow-[0_24px_60px_rgb(20_40_45/0.22)] lg:right-16 lg:bottom-36 lg:h-[min(37.5rem,calc(100dvh-11rem))]',
		'origin-bottom-right',
		open ? 'visible translate-y-0 scale-100 opacity-100' : 'invisible translate-y-3 scale-[0.97] opacity-0',
	]}
>
	<header class="flex items-center gap-3 bg-brand px-4 py-3.5 text-surface">
		<span class="relative shrink-0">
			<img src={avatar} alt="" width="40" height="40" class="size-10 rounded-full object-cover object-top ring-2 ring-surface/25" />
			<span class="absolute right-0 bottom-0 size-2.5 rounded-full bg-[#25D366] ring-2 ring-brand"></span>
		</span>
		<div class="min-w-0 flex-1 leading-tight">
			<p class="m-0 truncate font-display text-base font-semibold">{text.title}</p>
			<p class="m-0 truncate text-xs text-surface/75">{text.subtitle}</p>
		</div>
		{#if turns.length > 0}
			<button type="button" onclick={restart} title={text.restart} aria-label={text.restart} class="grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-surface/85 transition hover:bg-surface/15 hover:text-surface">
				<svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg>
			</button>
		{/if}
		<button type="button" data-assistant-close onclick={() => setOpen(false)} title={text.closeChat} aria-label={text.closeChat} class="grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-surface/85 transition hover:bg-surface/15 hover:text-surface">
			<svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>
		</button>
	</header>

	<div bind:this={list} data-assistant-log aria-live="polite" class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain bg-mist/30 px-4 py-4">
		<p class="m-0 max-w-[85%] self-start rounded-2xl rounded-bl-md bg-surface px-3.5 py-2.5 text-[0.92rem] leading-relaxed shadow-[0_1px_2px_rgb(20_40_45/0.06)]">{text.welcome}</p>

		{#if open && turns.length === 0}
			<div class="flex flex-col items-start gap-2 pt-1">
				{#each text.suggestions as suggestion (suggestion)}
					<button type="button" data-assistant-suggestion onclick={() => send(suggestion)} class="cursor-pointer rounded-full border border-brand/30 bg-surface px-3.5 py-1.5 text-left font-body text-sm text-brand transition hover:border-brand hover:bg-brand hover:text-surface">
						{suggestion}
					</button>
				{/each}
			</div>
		{/if}

		{#each turns as turn, index (index)}
			{#if turn.role === 'user'}
				<p data-assistant-user class="m-0 max-w-[85%] self-end rounded-2xl rounded-br-md bg-brand px-3.5 py-2.5 text-[0.92rem] leading-relaxed whitespace-pre-wrap text-surface">{turn.content}</p>
			{:else}
				<p data-assistant-assistant class="m-0 max-w-[85%] self-start rounded-2xl rounded-bl-md bg-surface px-3.5 py-2.5 text-[0.92rem] leading-relaxed whitespace-pre-wrap shadow-[0_1px_2px_rgb(20_40_45/0.06)]">{#each pieces(turn.content) as piece, pieceIndex (pieceIndex)}{#if piece.href}<a href={piece.href} target={piece.href.startsWith('http') ? '_blank' : undefined} rel={piece.href.startsWith('http') ? 'noopener noreferrer' : undefined} class="font-medium text-brand underline decoration-brand/40 underline-offset-2 hover:decoration-brand">{piece.text}</a>{:else}{piece.text}{/if}{/each}</p>
			{/if}
		{/each}

		{#if sending}
			<p class="m-0 inline-flex items-center gap-1 self-start rounded-2xl rounded-bl-md bg-surface px-4 py-3.5 shadow-[0_1px_2px_rgb(20_40_45/0.06)]" aria-label={text.thinking}>
				{#each [0, 1, 2] as dot (dot)}
					<span class="size-1.5 animate-bounce rounded-full bg-muted motion-reduce:animate-none" style={`animation-delay:${dot * 150}ms`}></span>
				{/each}
			</p>
		{/if}

		{#if error}
			<p data-assistant-error role="alert" class="m-0 self-stretch rounded-xl border border-[#e8b4b4] bg-[#fdf1f1] px-3.5 py-2.5 text-sm text-[#8a2c2c]">
				{text.errors[error]}
			</p>
		{/if}
	</div>

	<form
		class="border-t border-line bg-surface px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
		onsubmit={(event) => {
			event.preventDefault();
			send(draft);
		}}
	>
		<div class="flex items-end gap-2 rounded-2xl border border-card-border/60 bg-mist-light/40 py-1.5 pr-1.5 pl-3.5 transition focus-within:border-brand">
			<textarea
				bind:this={input}
				bind:value={draft}
				data-assistant-input
				rows="1"
				maxlength={MAX_MESSAGE_CHARS}
				placeholder={text.placeholder}
				aria-label={text.placeholder}
				onkeydown={onKeydown}
				class="field-sizing-content max-h-28 min-h-9 flex-1 resize-none border-0 bg-transparent py-2 font-body text-[0.95rem] leading-snug text-ink outline-none placeholder:text-muted"
			></textarea>
			<button
				type="submit"
				data-assistant-send
				disabled={sending || !draft.trim()}
				aria-label={text.send}
				title={text.send}
				class="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-brand text-surface transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand"
			>
				<svg viewBox="0 0 24 24" class="size-4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"></path></svg>
			</button>
		</div>
		<p class="m-0 mt-2 text-center text-[0.7rem] leading-snug text-muted">{text.disclaimer}</p>
	</form>
</section>
