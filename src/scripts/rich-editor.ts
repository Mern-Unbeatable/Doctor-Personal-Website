/**
 * The rich text editor of the dashboard forms: one editor, two sizes.
 *
 * - "full" (blog articles): paragraph or heading, bold, italic, underline, strike, quote, lists, alignment, link,
 *   picture (uploaded, with a description) and a preview.
 * - "mini" (a paragraph of a fixed page section): bold, italic, lists and link.
 *
 * Nothing here can change fonts, colours or sizes: the website's own styles decide those. The editor writes clean HTML
 * into the field's textarea, so saving works exactly as before; the server cleans the HTML again before it is saved.
 * Pasted text arrives as plain text (Word or Google Docs formatting is dropped).
 */
import { Editor, Extension } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { Placeholder } from '@tiptap/extensions';
import { isRichHtml, normalizeLink, textToHtml } from '../lib/rich-text/text';

type Variant = 'full' | 'mini';
type Align = 'left' | 'center' | 'right' | 'justify';

const ICONS: Record<string, string> = {
	bold: '<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>',
	italic: '<path d="M19 4h-9M14 20H5M15 4 9 20"/>',
	underline: '<path d="M6 4v6a6 6 0 0 0 12 0V4M4 20h16"/>',
	strike: '<path d="M16 4H9a3 3 0 0 0-2.83 4M14 12a4 4 0 0 1 0 8H6M4 12h16"/>',
	quote: '<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2zM5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/>',
	bullet: '<path d="M3 12h.01M3 18h.01M3 6h.01M8 12h13M8 18h13M8 6h13"/>',
	ordered: '<path d="M10 12h11M10 18h11M10 6h11M4 10h2M4 6h1v4M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>',
	left: '<path d="M15 12H3M17 18H3M21 6H3"/>',
	center: '<path d="M17 12H7M19 18H5M21 6H3"/>',
	right: '<path d="M21 12H9M21 18H7M21 6H3"/>',
	justify: '<path d="M3 12h18M3 18h18M3 6h18"/>',
	link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
	image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
	preview: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
};

const svg = (name: string) =>
	`<svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const BUTTON =
	'grid size-8 shrink-0 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-ink transition hover:bg-mist/60 aria-pressed:bg-brand aria-pressed:text-surface disabled:cursor-not-allowed disabled:opacity-40';
const SMALL_INPUT =
	'min-w-0 flex-1 rounded-lg border border-card-border/60 bg-surface px-3 py-2 font-body text-sm text-ink outline-none placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20';
const SMALL_BUTTON = 'cursor-pointer rounded-lg border px-3 py-2 font-body text-sm font-medium transition';
const PRIMARY = `${SMALL_BUTTON} border-brand bg-brand text-surface hover:bg-brand/90`;
const SECONDARY = `${SMALL_BUTTON} border-card-border/60 bg-transparent text-ink hover:bg-mist/60`;

/** Alignment is saved as one of the site's classes, never as an inline style (see lib/rich-text/sanitize.ts). */
const ALIGN_OF: Record<string, Align> = { 'text-center': 'center', 'text-right': 'right', 'text-justify': 'justify' };

function alignExtension() {
	return Extension.create({
		name: 'siteAlign',
		addGlobalAttributes() {
			return [
				{
					types: ['paragraph', 'heading'],
					attributes: {
						align: {
							default: null,
							parseHTML: (element: HTMLElement) => Object.entries(ALIGN_OF).find(([name]) => element.classList.contains(name))?.[1] ?? null,
							renderHTML: (attributes: { align?: Align | null }) =>
								attributes.align && attributes.align !== 'left' ? { class: `text-${attributes.align}` } : {},
						},
					},
				},
			];
		},
	});
}

/** The editor's HTML for the textarea. A paragraphs field keeps one paragraph (or list) per entry, a blank line apart. */
function serialize(editor: Editor, paragraphs: boolean): string {
	if (editor.isEmpty) return '';
	const html = editor.getHTML();
	if (!paragraphs) return html;
	const holder = document.createElement('div');
	holder.innerHTML = html;
	return [...holder.children].map((block) => block.outerHTML).join('\n\n');
}

/** What the textarea holds, as editor HTML: old plain text becomes paragraphs, one per line. */
function initialHtml(value: string, paragraphs: boolean): string {
	if (!value.trim()) return '';
	const pieces = paragraphs ? value.split(/\r?\n\s*\r?\n/) : [value];
	return pieces.map((piece) => (isRichHtml(piece) ? piece : textToHtml(piece))).join('');
}

async function uploadPicture(file: File): Promise<{ src: string; width: number; height: number } | string> {
	const body = new FormData();
	body.append('file', file);
	try {
		const response = await fetch('/api/admin/upload', { method: 'POST', headers: { 'X-Requested-With': 'dashboard' }, body });
		const data = (await response.json().catch(() => ({}))) as { src?: string; width?: number; height?: number; error?: string };
		if (response.ok && data.src) return { src: data.src, width: data.width ?? 0, height: data.height ?? 0 };
		return data.error ?? 'Upload failed.';
	} catch {
		return 'Could not reach the server.';
	}
}

function toast(message: string, kind: 'success' | 'error' = 'error'): void {
	window.dispatchEvent(new CustomEvent('dashboard:toast', { detail: { message, kind } }));
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, attributes: Record<string, string> = {}): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	node.className = className;
	for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
	return node;
}

function mount(shell: HTMLElement): void {
	if (shell.dataset.richReady) return;
	const textarea = shell.querySelector<HTMLTextAreaElement>(':scope > textarea[data-input]');
	if (!textarea) return;
	shell.dataset.richReady = 'true';

	const variant: Variant = shell.dataset.variant === 'full' ? 'full' : 'mini';
	const full = variant === 'full';
	const paragraphs = shell.dataset.paragraphs === 'true';
	const disabled = shell.dataset.disabled === 'true' || textarea.disabled;
	const label = shell.dataset.label ?? 'Text';

	const frame = element('div', 'rich-editor flex flex-col overflow-hidden rounded-[0.625rem] border border-card-border/60 bg-surface transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20');
	const toolbar = element('div', 'flex flex-wrap items-center gap-0.5 border-b border-card-border/40 bg-mist-light/40 px-1.5 py-1', { role: 'toolbar', 'aria-label': `${label}: formatting` });
	const panel = element('div', 'hidden flex-wrap items-center gap-2 border-b border-card-border/40 bg-mist-light/25 px-2.5 py-2');
	const surface = element('div', 'min-w-0');
	const preview = element('div', 'rich-text hidden min-h-24 px-3.5 py-3 font-body text-[0.95rem] leading-relaxed text-ink', { 'data-rich-preview': '' });
	frame.append(toolbar, panel, surface, preview);
	textarea.after(frame);
	textarea.hidden = true;

	const minHeight = `${Math.max(2, Number(textarea.rows) || 4) * 1.6 + 1.5}rem`;
	const editor = new Editor({
		element: surface,
		editable: !disabled,
		content: initialHtml(textarea.value, paragraphs),
		extensions: [
			StarterKit.configure({
				heading: full ? { levels: [2, 3] } : false,
				blockquote: full ? {} : false,
				strike: full ? {} : false,
				underline: full ? {} : false,
				code: false,
				codeBlock: false,
				horizontalRule: false,
				link: { openOnClick: false, autolink: true, defaultProtocol: 'https', protocols: ['mailto'], HTMLAttributes: { rel: 'noopener', target: null } },
			}),
			...(full ? [Image.configure({ inline: false, allowBase64: false }), alignExtension()] : []),
			Placeholder.configure({ placeholder: shell.dataset.placeholder ?? '' }),
		],
		editorProps: {
			attributes: {
				class: 'rich-text rich-editor-surface px-3.5 py-3 font-body text-sm leading-relaxed text-ink outline-none',
				style: `min-height:${minHeight}`,
				role: 'textbox',
				'aria-multiline': 'true',
				'aria-label': label,
				spellcheck: 'true',
			},
			// Text from Word, Google Docs or a web page comes in as plain paragraphs. A copy from another editor here keeps its marks.
			handlePaste: (_view, event) => {
				const data = event.clipboardData;
				const html = data?.getData('text/html') ?? '';
				if (!html || html.includes('data-pm-slice')) return false;
				const text = data?.getData('text/plain') ?? '';
				if (!text.trim()) return true;
				editor.chain().focus().insertContent(textToHtml(text)).run();
				return true;
			},
		},
		onUpdate: ({ editor: changed }) => {
			textarea.value = serialize(changed, paragraphs);
			textarea.dispatchEvent(new Event('input', { bubbles: true }));
		},
		onSelectionUpdate: () => refresh(),
		onTransaction: () => refresh(),
	});

	// ---------------------------------------------------------------- toolbar
	type Tool = { name: string; title: string; run: () => void; active?: () => boolean };
	const tools: Tool[] = [];
	const buttons = new Map<string, HTMLButtonElement>();
	const add = (tool: Tool) => {
		const button = element('button', BUTTON, { type: 'button', title: tool.title, 'aria-label': tool.title });
		if (tool.active) button.setAttribute('aria-pressed', 'false');
		button.innerHTML = svg(tool.name);
		button.addEventListener('mousedown', (event) => event.preventDefault()); // keep the text selected
		button.addEventListener('click', tool.run);
		toolbar.append(button);
		buttons.set(tool.name, button);
		tools.push(tool);
	};
	const divider = () => toolbar.append(element('span', 'mx-1 h-5 w-px bg-card-border/50', { 'aria-hidden': 'true' }));
	const chain = () => editor.chain().focus();

	let blockSelect: HTMLSelectElement | null = null;
	if (full) {
		blockSelect = element('select', 'mr-1 h-8 cursor-pointer rounded-md border border-card-border/50 bg-surface px-2 font-body text-sm text-ink outline-none focus:border-brand', { 'aria-label': 'Paragraph or heading' });
		blockSelect.innerHTML = '<option value="p">Paragraph</option><option value="h2">Heading</option><option value="h3">Subheading</option>';
		blockSelect.addEventListener('change', () => {
			const value = blockSelect!.value;
			if (value === 'p') chain().setParagraph().run();
			else chain().setHeading({ level: value === 'h2' ? 2 : 3 }).run();
		});
		toolbar.append(blockSelect);
	}
	add({ name: 'bold', title: 'Bold', run: () => chain().toggleBold().run(), active: () => editor.isActive('bold') });
	add({ name: 'italic', title: 'Italic', run: () => chain().toggleItalic().run(), active: () => editor.isActive('italic') });
	if (full) {
		add({ name: 'underline', title: 'Underline', run: () => chain().toggleUnderline().run(), active: () => editor.isActive('underline') });
		add({ name: 'strike', title: 'Strikethrough', run: () => chain().toggleStrike().run(), active: () => editor.isActive('strike') });
		divider();
		add({ name: 'quote', title: 'Quote', run: () => chain().toggleBlockquote().run(), active: () => editor.isActive('blockquote') });
	} else {
		divider();
	}
	add({ name: 'bullet', title: 'Bulleted list', run: () => chain().toggleBulletList().run(), active: () => editor.isActive('bulletList') });
	add({ name: 'ordered', title: 'Numbered list', run: () => chain().toggleOrderedList().run(), active: () => editor.isActive('orderedList') });
	if (full) {
		divider();
		const alignNow = (): Align => (editor.getAttributes('heading').align ?? editor.getAttributes('paragraph').align ?? 'left') as Align;
		for (const align of ['left', 'center', 'right', 'justify'] as const) {
			add({
				name: align,
				title: `Align ${align}`,
				run: () => {
					const value = align === 'left' ? null : align;
					chain().updateAttributes('paragraph', { align: value }).updateAttributes('heading', { align: value }).run();
				},
				active: () => alignNow() === align,
			});
		}
	}
	divider();
	add({ name: 'link', title: 'Link', run: () => openLinkPanel(), active: () => editor.isActive('link') });
	if (full) {
		add({ name: 'image', title: 'Picture', run: () => openImagePanel() });
		divider();
		add({
			name: 'preview',
			title: 'Preview',
			run: () => {
				const showing = !preview.classList.contains('hidden');
				preview.classList.toggle('hidden', showing);
				surface.classList.toggle('hidden', !showing);
				for (const [name, button] of buttons) if (name !== 'preview') button.disabled = !showing;
				if (blockSelect) blockSelect.disabled = !showing;
				if (!showing) preview.innerHTML = editor.isEmpty ? '<p class="text-muted">Nothing written yet.</p>' : editor.getHTML();
				buttons.get('preview')!.setAttribute('aria-pressed', String(!showing));
			},
		});
		buttons.get('preview')!.setAttribute('aria-pressed', 'false');
	}

	function refresh(): void {
		for (const tool of tools) if (tool.active) buttons.get(tool.name)?.setAttribute('aria-pressed', String(tool.active()));
		if (blockSelect) blockSelect.value = editor.isActive('heading', { level: 2 }) ? 'h2' : editor.isActive('heading', { level: 3 }) ? 'h3' : 'p';
	}

	// ---------------------------------------------------------------- link and picture panels
	const closePanel = () => {
		panel.replaceChildren();
		panel.classList.add('hidden');
		panel.classList.remove('flex');
	};
	const showPanel = (...children: HTMLElement[]) => {
		panel.replaceChildren(...children);
		panel.classList.remove('hidden');
		panel.classList.add('flex');
		children.find((child): child is HTMLInputElement => child instanceof HTMLInputElement)?.focus();
	};
	panel.addEventListener('keydown', (event) => {
		if (event.key === 'Escape') {
			event.preventDefault();
			closePanel();
			editor.commands.focus();
		}
		// Enter inside a panel applies it (and never submits the whole form).
		if (event.key === 'Enter' && event.target instanceof HTMLInputElement && event.target.type !== 'file') {
			event.preventDefault();
			panel.querySelector<HTMLButtonElement>('[data-apply]')?.click();
		}
	});

	function openLinkPanel(): void {
		const current = (editor.getAttributes('link').href as string | undefined) ?? '';
		const input = element('input', SMALL_INPUT, { type: 'text', inputmode: 'url', placeholder: 'https://example.com or name@example.com', 'aria-label': 'Link address' });
		input.value = current;
		const apply = element('button', PRIMARY, { type: 'button', 'data-apply': '' });
		apply.textContent = current ? 'Update link' : 'Add link';
		apply.addEventListener('click', () => {
			const href = normalizeLink(input.value);
			if (!href) {
				toast('Enter a web address (https://...) or an email address.');
				input.focus();
				return;
			}
			const range = chain().extendMarkRange('link');
			if (editor.state.selection.empty && !current) range.insertContent({ type: 'text', text: input.value.trim(), marks: [{ type: 'link', attrs: { href } }] }).run();
			else range.setLink({ href }).run();
			closePanel();
		});
		const children: HTMLElement[] = [input, apply];
		if (current) {
			const remove = element('button', SECONDARY, { type: 'button' });
			remove.textContent = 'Remove link';
			remove.addEventListener('click', () => {
				chain().extendMarkRange('link').unsetLink().run();
				closePanel();
			});
			children.push(remove);
		}
		const cancel = element('button', SECONDARY, { type: 'button' });
		cancel.textContent = 'Cancel';
		cancel.addEventListener('click', () => {
			closePanel();
			editor.commands.focus();
		});
		children.push(cancel);
		showPanel(...children);
	}

	function openImagePanel(): void {
		let uploaded: { src: string; width: number; height: number } | null = null;
		const choose = element('label', `${SECONDARY} inline-flex items-center gap-2`);
		const file = element('input', 'sr-only', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif' });
		const chooseText = element('span', '');
		chooseText.textContent = 'Upload picture';
		choose.append(file, chooseText);
		const alt = element('input', SMALL_INPUT, { type: 'text', placeholder: 'Picture description (read aloud by screen readers)', 'aria-label': 'Picture description' });
		const insert = element('button', PRIMARY, { type: 'button', 'data-apply': '' });
		insert.textContent = 'Insert picture';
		insert.disabled = true;
		file.addEventListener('change', async () => {
			const chosen = file.files?.[0];
			if (!chosen) return;
			chooseText.textContent = 'Uploading...';
			const result = await uploadPicture(chosen);
			file.value = '';
			if (typeof result === 'string') {
				chooseText.textContent = 'Upload picture';
				toast(result);
				return;
			}
			uploaded = result;
			chooseText.textContent = 'Uploaded. Change';
			insert.disabled = false;
			alt.focus();
		});
		insert.addEventListener('click', () => {
			if (!uploaded) return;
			if (!alt.value.trim()) {
				toast('Write a short description of the picture first.');
				alt.focus();
				return;
			}
			chain()
				.setImage({ src: uploaded.src, alt: alt.value.trim(), ...(uploaded.width ? { width: uploaded.width, height: uploaded.height } : {}) } as never)
				.run();
			closePanel();
		});
		const cancel = element('button', SECONDARY, { type: 'button' });
		cancel.textContent = 'Cancel';
		cancel.addEventListener('click', () => {
			closePanel();
			editor.commands.focus();
		});
		showPanel(choose, alt, insert, cancel);
	}

	if (disabled) toolbar.hidden = true;
	refresh();
}

/** Draws every editor under `root` (the whole form, or a repeating section just added). */
export function initRichEditors(root: ParentNode = document): void {
	root.querySelectorAll<HTMLElement>('[data-rich-editor]').forEach(mount);
}
