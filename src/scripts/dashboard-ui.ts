/**
 * Client behaviour for the dashboard: confirm modal, toasts, API calls, the schema-driven
 * edit forms (repeating sections, image upload, validation messages) and delete buttons.
 */

import { toBanglaDigits, toLatinDigits } from '../lib/dashboard/schema';
import { chargeFor, netOf, type ChargeType } from '../lib/finance/charge';
import { adminRequest, createCollection, deleteCollection, deleteRecord, lookupCollection, moveRecord, updateCollection, uploadImage as sendImage } from '../lib/api/api';
import { collectionBody } from '../lib/finance/finance';
import { setBackendUrl } from '../lib/api/backend';
import { liveToken } from '../lib/state/auth';

type ApiResponse = { ok: boolean; status: number; data: Record<string, unknown> };

// ---------------------------------------------------------------------------
// Toasts and flash messages (shown after a redirect)
// ---------------------------------------------------------------------------

const FLASH_KEY = 'dr-flash';

/** How long a message stays: long enough to read, longer for a problem. Hovering it keeps it open. */
const TOAST_MS = { success: 4500, error: 7000 } as const;
const MOST_TOASTS = 3;
const SVG = 'http://www.w3.org/2000/svg';

function icon(kind: 'success' | 'error'): SVGSVGElement {
	const svg = document.createElementNS(SVG, 'svg');
	svg.setAttribute('viewBox', '0 0 24 24');
	svg.setAttribute('fill', 'none');
	svg.setAttribute('stroke', 'currentColor');
	svg.setAttribute('stroke-width', '2.4');
	svg.setAttribute('stroke-linecap', 'round');
	svg.setAttribute('stroke-linejoin', 'round');
	svg.setAttribute('aria-hidden', 'true');
	svg.setAttribute('class', 'size-4');
	const path = document.createElementNS(SVG, 'path');
	path.setAttribute('d', kind === 'error' ? 'M12 7v6M12 17h.01' : 'M5 12.5l4.5 4.5L19 7.5');
	svg.append(path);
	return svg;
}

/**
 * A small card in the corner: an icon, the message, an optional line under it, a close button and a bar that runs out
 * when the card goes away. It slides in, pauses while the pointer is on it, and slides out.
 */
function toast(message: string, kind: 'success' | 'error' = 'success', detail = ''): void {
	const region = document.querySelector<HTMLElement>('[data-toast-region]');
	if (!region) return;
	const item = document.createElement('div');
	item.setAttribute('role', kind === 'error' ? 'alert' : 'status');
	item.dataset.toast = kind;
	item.className = 'dash-toast pointer-events-auto relative flex w-[min(23rem,calc(100vw-2rem))] items-start gap-3 overflow-hidden rounded-2xl border border-card-border/40 bg-surface py-3.5 pr-11 pl-3.5 text-left text-ink shadow-[0_18px_45px_rgb(20_40_45/0.2)]';

	const badge = document.createElement('span');
	badge.className = `grid size-8 shrink-0 place-items-center rounded-full text-surface ${kind === 'error' ? 'bg-[#b42318]' : 'bg-brand'}`;
	badge.append(icon(kind));

	const words = document.createElement('div');
	words.className = 'min-w-0 flex-1 pt-0.5';
	const title = document.createElement('p');
	title.className = 'm-0 font-body text-sm font-semibold leading-snug text-ink';
	title.textContent = message;
	words.append(title);
	if (detail) {
		const line = document.createElement('p');
		line.className = 'm-0 mt-0.5 font-body text-[0.8rem] leading-snug text-muted';
		line.textContent = detail;
		words.append(line);
	}

	const close = document.createElement('button');
	close.type = 'button';
	close.setAttribute('aria-label', 'Dismiss');
	close.className = 'absolute top-2.5 right-2.5 grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted transition hover:bg-mist/60 hover:text-ink';
	close.innerHTML = '<svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

	const bar = document.createElement('span');
	bar.setAttribute('aria-hidden', 'true');
	bar.className = `dash-toast-bar absolute bottom-0 left-0 h-0.75 w-full origin-left ${kind === 'error' ? 'bg-[#b42318]/70' : 'bg-brand/60'}`;
	bar.style.animationDuration = `${TOAST_MS[kind]}ms`;

	const leave = () => {
		if (item.dataset.leaving) return;
		item.dataset.leaving = '';
		item.addEventListener('animationend', () => item.remove(), { once: true });
		// No animation (reduced motion): remove at once.
		window.setTimeout(() => item.remove(), 400);
	};
	bar.addEventListener('animationend', leave);
	close.addEventListener('click', leave);

	item.append(badge, words, close, bar);
	region.append(item);
	// Only the newest few stay on screen.
	const shown = [...region.querySelectorAll<HTMLElement>('[data-toast]:not([data-leaving])')];
	for (const old of shown.slice(0, Math.max(0, shown.length - MOST_TOASTS))) old.querySelector('button')?.click();
}

// Svelte parts of the dashboard show their messages the same way.
window.addEventListener('dashboard:toast', (event) => {
	const { message, kind, detail } = (event as CustomEvent<{ message: string; kind?: 'success' | 'error'; detail?: string }>).detail ?? {};
	if (message) toast(message, kind ?? 'success', detail ?? '');
});

function flash(message: string): void {
	try {
		sessionStorage.setItem(FLASH_KEY, message);
	} catch {
		/* private mode: the toast is simply skipped */
	}
}

// In development the dev server reloads open pages when a data file changes, which can cancel a
// redirect that was just started. Remember where we were going, and from where, and finish the trip only when that
// same page is shown again. Anywhere else (the visitor moved on) the trip is forgotten, so nobody is sent back.
const NEXT_KEY = 'dr-next';
const here = () => window.location.pathname + window.location.search;

function goTo(url: string): void {
	try {
		sessionStorage.setItem(NEXT_KEY, JSON.stringify({ to: url, from: here(), at: Date.now() }));
	} catch {
		/* ignore */
	}
	window.location.href = url;
}

function finishPendingRedirect(): boolean {
	try {
		const saved = sessionStorage.getItem(NEXT_KEY);
		if (!saved) return false;
		sessionStorage.removeItem(NEXT_KEY);
		const { to, from, at } = JSON.parse(saved) as { to?: string; from?: string; at?: number };
		// Only a trip started a moment ago: an old one (the visitor went elsewhere and came back later) is forgotten.
		const fresh = typeof at === 'number' && Date.now() - at < 10_000;
		if (to && fresh && here() === from && here() !== to) {
			window.location.href = to;
			return true;
		}
	} catch {
		/* ignore */
	}
	return false;
}

function showFlash(): void {
	try {
		const message = sessionStorage.getItem(FLASH_KEY);
		if (message) {
			sessionStorage.removeItem(FLASH_KEY);
			toast(message);
		}
	} catch {
		/* ignore */
	}
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

async function api(method: string, url: string, body?: unknown): Promise<ApiResponse> {
	const answer = await adminRequest(method.toLowerCase() as 'get' | 'post' | 'put' | 'delete', url, body);
	if (answer.status === 401) window.location.href = '/login';
	return answer;
}

/**
 * A new collection goes to POST /api/collections. The pencil saves with PATCH /api/collections/{{id}} and the same fields.
 * Null means that address is not on this backend (the local save still runs).
 * The saved response has no body, so a success is only the status.
 */
async function saveCollection(enabled: boolean, id: string | null, values: Record<string, unknown>): Promise<ApiResponse | null> {
	if (!enabled) return null;
	const backendUrl = document.querySelector<HTMLElement>('[data-backend-url]')?.dataset.backendUrl ?? '';
	if (!backendUrl) return null;
	setBackendUrl(backendUrl);
	const body = collectionBody(values);
	const answer = id ? await updateCollection(id, body) : await createCollection(body);
	if (answer.status === 404) return null;
	if (answer.status === 401) window.location.href = '/login';
	return answer;
}

// ---------------------------------------------------------------------------
// Confirm modal
// ---------------------------------------------------------------------------

function confirmDialog(options: { title: string; message: string; confirmLabel?: string }): Promise<boolean> {
	const dialog = document.querySelector<HTMLDialogElement>('[data-confirm-dialog]');
	if (!dialog) return Promise.resolve(window.confirm(options.message));
	dialog.querySelector('[data-confirm-title]')!.textContent = options.title;
	dialog.querySelector('[data-confirm-message]')!.textContent = options.message;
	const confirmButton = dialog.querySelector<HTMLButtonElement>('[data-confirm-yes]')!;
	confirmButton.textContent = options.confirmLabel ?? 'Delete';

	return new Promise((resolve) => {
		const finish = (answer: boolean) => {
			dialog.removeEventListener('close', onClose);
			if (dialog.open) dialog.close();
			resolve(answer);
		};
		const onClose = () => resolve(dialog.returnValue === 'yes');
		dialog.returnValue = 'no';
		dialog.addEventListener('close', onClose, { once: true });
		confirmButton.onclick = () => {
			dialog.returnValue = 'yes';
			dialog.close();
		};
		dialog.querySelector<HTMLButtonElement>('[data-confirm-no]')!.onclick = () => finish(false);
		dialog.showModal();
		dialog.querySelector<HTMLButtonElement>('[data-confirm-no]')!.focus();
	});
}

// ---------------------------------------------------------------------------
// Delete buttons on list pages
// ---------------------------------------------------------------------------

function initDeleteButtons(): void {
	document.addEventListener('click', async (event) => {
		const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-delete]');
		if (!button) return;
		const { collection, id, name, singular } = button.dataset;
		const confirmed = await confirmDialog({
			title: `Delete this ${singular ?? 'record'}?`,
			message: `"${name}" will be permanently removed${button.dataset.public === 'true' ? ' and disappear from your website' : ''}. This cannot be undone.`,
			confirmLabel: 'Yes, delete',
		});
		if (!confirmed) return;
		button.disabled = true;
		if (button.dataset.backendDelete === 'collections') {
			const backendUrl = document.querySelector<HTMLElement>('[data-backend-url]')?.dataset.backendUrl ?? '';
			if (backendUrl) setBackendUrl(backendUrl);
		}
		const result = button.dataset.backendDelete === 'collections'
			? await deleteCollection(id ?? '')
			: await deleteRecord(collection ?? '', id ?? '');
		if (result.ok) {
			flash(`Deleted "${name}".`);
			if (button.dataset.after) goTo(button.dataset.after);
			else window.location.reload();
		} else {
			button.disabled = false;
			toast(String(result.data.error ?? 'Could not delete.'), 'error');
		}
	});
}

// ---------------------------------------------------------------------------
// Edit forms
// ---------------------------------------------------------------------------

const scopeOf = (el: Element) => el.closest('[data-scope]');
const groupScope = (wrapper: Element) => wrapper.querySelector(':scope > fieldset > [data-scope]')!;
const repeaterOf = (wrapper: Element) => wrapper.querySelector<HTMLElement>(':scope > [data-repeater]')!;
const itemsOf = (wrapper: Element) => [...repeaterOf(wrapper).querySelectorAll(':scope > [data-items] > [data-item]')];
const fieldsIn = (scope: Element) =>
	[...scope.querySelectorAll<HTMLElement>('[data-field]')].filter((el) => scopeOf(el.parentElement ?? el) === scope);

function readScope(scope: Element): Record<string, unknown> {
	const out: Record<string, unknown> = {};
	for (const wrapper of fieldsIn(scope)) {
		const key = wrapper.dataset.key!;
		switch (wrapper.dataset.type) {
			case 'boolean':
				out[key] = wrapper.querySelector<HTMLInputElement>('[data-input]')!.checked;
				break;
			case 'image': {
				const value = (name: string) => wrapper.querySelector<HTMLInputElement>(`[data-image-${name}]`)!.value;
				out[key] = { src: value('src'), alt: value('alt'), width: value('width'), height: value('height') };
				break;
			}
			case 'group':
				out[key] = readScope(groupScope(wrapper));
				break;
			case 'repeater':
				out[key] = itemsOf(wrapper).map((item) => readScope(item));
				break;
			default:
				out[key] = wrapper.querySelector<HTMLInputElement>('[data-input]')!.value;
		}
	}
	return out;
}

function findWrapper(scope: Element, parts: string[]): HTMLElement | null {
	const [key, ...rest] = parts;
	const wrapper = fieldsIn(scope).find((el) => el.dataset.key === key);
	if (!wrapper || rest.length === 0) return wrapper ?? null;
	const type = wrapper.dataset.type;
	if (type === 'group') return findWrapper(groupScope(wrapper), rest) ?? wrapper;
	if (type === 'repeater') {
		const item = itemsOf(wrapper)[Number(rest[0])];
		if (!item) return wrapper;
		return rest.length === 1 ? (item as HTMLElement) : (findWrapper(item, rest.slice(1)) ?? wrapper);
	}
	return wrapper; // image.src and similar: show under the image field
}

/** A field with an error may sit in a section or tab that is not showing: open it, so the message is seen. */
function revealField(field: HTMLElement): void {
	const part = field.closest<HTMLElement>('[data-form-part]');
	const select = document.querySelector<HTMLSelectElement>('[data-section-select]');
	if (part?.hidden && select && part.dataset.formPart) {
		select.value = part.dataset.formPart;
		select.dispatchEvent(new Event('change'));
	}
	const panel = field.closest<HTMLElement>('[data-settings-tab-panel]');
	if (panel?.hidden) document.querySelector<HTMLElement>(`[data-settings-tab="${panel.dataset.settingsTabPanel}"]`)?.click();
}

function clearErrors(form: HTMLElement): void {
	form.querySelectorAll<HTMLElement>('[data-error]').forEach((el) => {
		el.textContent = '';
		el.hidden = true;
	});
	form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
}

function showErrors(form: HTMLElement, errors: Record<string, string>): HTMLElement | null {
	let first: HTMLElement | null = null;
	for (const [path, message] of Object.entries(errors)) {
		const wrapper = findWrapper(form, path.split('.'));
		const box = wrapper?.querySelector<HTMLElement>(':scope > [data-error]') ?? wrapper?.querySelector<HTMLElement>('[data-error]');
		if (!wrapper || !box) continue;
		box.textContent = message;
		box.hidden = false;
		wrapper.querySelector('[data-input], [data-image-src]')?.setAttribute('aria-invalid', 'true');
		wrapper.querySelector('[data-image-card]')?.setAttribute('aria-invalid', 'true');
		first ??= wrapper;
	}
	return first;
}

function renumber(repeater: HTMLElement): void {
	const label = repeater.dataset.itemLabel ?? 'Item';
	const items = repeater.querySelectorAll<HTMLElement>(':scope > [data-items] > [data-item]');
	items.forEach((item, index) => {
		const title = item.querySelector<HTMLElement>(':scope > [data-item-header] [data-item-title]');
		if (title) title.textContent = `${label} ${index + 1}`;
		const up = item.querySelector<HTMLButtonElement>(':scope > [data-item-header] [data-move="up"]');
		const down = item.querySelector<HTMLButtonElement>(':scope > [data-item-header] [data-move="down"]');
		if (up) up.disabled = index === 0;
		if (down) down.disabled = index === items.length - 1;
	});
	const empty = repeater.querySelector<HTMLElement>(':scope > [data-empty]');
	if (empty) empty.hidden = items.length > 0;
}

const uploadImage = sendImage;

function initImageField(wrapper: HTMLElement): void {
	const src = wrapper.querySelector<HTMLInputElement>('[data-image-src]')!;
	const preview = wrapper.querySelector<HTMLImageElement>('[data-image-preview]')!;
	const placeholder = wrapper.querySelector<HTMLElement>('[data-image-placeholder]');
	const caption = wrapper.querySelector<HTMLElement>('[data-image-caption]');
	const button = wrapper.querySelector<HTMLElement>('[data-image-button]');
	const buttonText = wrapper.querySelector<HTMLElement>('[data-image-button-text]');
	const PRIMARY = ['border-brand', 'bg-brand', 'text-surface', 'hover:bg-feature'];
	const SECONDARY = ['border-card-border', 'bg-transparent', 'text-brand', 'hover:bg-mist/60'];
	const sync = () => {
		const has = src.value.trim() !== '';
		preview.hidden = !has;
		if (has) preview.src = src.value;
		if (placeholder) placeholder.hidden = has;
		if (caption) caption.textContent = has ? 'Picture added' : 'Add a picture';
		if (buttonText) buttonText.textContent = has ? 'Change photo' : 'Upload photo';
		// With a picture the button steps back (outlined); without one it is the main thing to do.
		button?.classList.remove(...(has ? PRIMARY : SECONDARY));
		button?.classList.add(...(has ? SECONDARY : PRIMARY));
	};
	src.addEventListener('input', sync);
	sync();

	const file = wrapper.querySelector<HTMLInputElement>('[data-image-file]')!;
	const status = wrapper.querySelector<HTMLElement>('[data-image-status]')!;
	const upload = async (chosen: File) => {
		status.textContent = 'Uploading...';
		const result = await uploadImage(chosen);
		file.value = '';
		if (typeof result === 'string') {
			status.textContent = '';
			toast(result, 'error');
			return;
		}
		src.value = result.src;
		wrapper.querySelector<HTMLInputElement>('[data-image-width]')!.value = String(result.width);
		wrapper.querySelector<HTMLInputElement>('[data-image-height]')!.value = String(result.height);
		status.textContent = 'Uploaded.';
		sync();
		wrapper.dispatchEvent(new Event('input', { bubbles: true }));
	};
	file.addEventListener('change', () => {
		const chosen = file.files?.[0];
		if (chosen) void upload(chosen);
	});

	// A photo dragged onto the card is uploaded the same way.
	const card = wrapper.querySelector<HTMLElement>('[data-image-card]');
	if (card && !file.disabled) {
		card.addEventListener('dragover', (event) => {
			if (!event.dataTransfer?.types.includes('Files')) return;
			event.preventDefault();
			card.dataset.dragging = '';
		});
		card.addEventListener('dragleave', (event) => {
			if (!card.contains(event.relatedTarget as Node | null)) delete card.dataset.dragging;
		});
		card.addEventListener('drop', (event) => {
			event.preventDefault();
			delete card.dataset.dragging;
			const dropped = event.dataTransfer?.files?.[0];
			if (dropped) void upload(dropped);
		});
	}
}

/** A new empty row at the end of a list (from the list's template). */
function appendRow(wrapper: HTMLElement): HTMLElement {
	const template = wrapper.querySelector<HTMLTemplateElement>(':scope > template')!;
	const fragment = template.content.cloneNode(true) as DocumentFragment;
	const item = fragment.firstElementChild as HTMLElement;
	wrapper.querySelector(':scope > [data-items]')!.append(fragment);
	initNested(item);
	renumber(wrapper);
	return item;
}

/** Tells the form that the person added, removed or moved a row, so the other language's list can do the same. */
const announceRow = (wrapper: HTMLElement, detail: { op: 'add' | 'remove' | 'move'; index?: number; to?: number }) =>
	wrapper.dispatchEvent(new CustomEvent('rowop', { bubbles: true, detail }));

const indexOfRow = (item: Element) => [...(item.parentElement?.children ?? [])].indexOf(item);

function initRepeater(wrapper: HTMLElement): void {
	renumber(wrapper);
	wrapper.addEventListener('click', (event) => {
		const target = event.target as HTMLElement;
		// Only react to this repeater's own controls, not those of a nested repeater.
		const owner = target.closest<HTMLElement>('[data-repeater]');
		if (owner !== wrapper) return;

		const addButton = target.closest<HTMLElement>('[data-add]');
		if (addButton && addButton.parentElement === wrapper) {
			const item = appendRow(wrapper);
			item.querySelector<HTMLElement>('[data-input]:not([hidden])')?.focus();
			announceRow(wrapper, { op: 'add' });
			return;
		}

		const item = target.closest<HTMLElement>('[data-item]');
		if (!item || item.parentElement?.parentElement !== wrapper) return;
		if (target.closest('[data-remove]')) {
			// Removing asks first: a card holds text the doctor may have spent time on.
			const heading = item.querySelector('[data-item-title]')?.textContent?.trim() || 'this item';
			const named = item.querySelector<HTMLInputElement>('input[type="text"][data-input]')?.value.trim();
			void confirmDialog({
				title: `Remove ${heading}?`,
				message: `${named ? `"${named}"` : heading} will be taken off this form. It leaves the website when you save, and nothing changes until then.`,
				confirmLabel: 'Yes, remove',
			}).then((confirmed) => {
				if (!confirmed || !item.isConnected) return;
				const index = indexOfRow(item);
				item.remove();
				renumber(wrapper);
				wrapper.dispatchEvent(new Event('input', { bubbles: true }));
				announceRow(wrapper, { op: 'remove', index });
			});
		} else if (target.closest('[data-move="up"]')) {
			const index = indexOfRow(item);
			item.previousElementSibling?.before(item);
			renumber(wrapper);
			announceRow(wrapper, { op: 'move', index, to: index - 1 });
		} else if (target.closest('[data-move="down"]')) {
			const index = indexOfRow(item);
			item.nextElementSibling?.after(item);
			renumber(wrapper);
			announceRow(wrapper, { op: 'move', index, to: index + 1 });
		}
	});
}

/**
 * List fields ("one item per line"): each item is its own input with a remove button and an "Add item" button.
 * A hidden textarea keeps the value as lines, so saving works exactly as before. Listeners sit on the document,
 * so rows inside repeater items that are added later work too.
 */
function syncLines(editor: HTMLElement): void {
	const textarea = editor.querySelector<HTMLTextAreaElement>(':scope > textarea[data-input]');
	if (!textarea) return;
	const rows = [...editor.querySelectorAll<HTMLInputElement>(':scope > [data-lines-list] > [data-line-row] > [data-line]')];
	const translating = !editor.querySelector(':scope > [data-lines-add]');
	// A translation keeps one line per English row (an empty row stays empty); an English list drops empty rows.
	textarea.value = (translating ? rows.map((input) => input.value) : rows.map((input) => input.value.trim()).filter(Boolean)).join('\n');
}

function addLine(editor: HTMLElement, after?: Element | null): void {
	const template = editor.querySelector<HTMLTemplateElement>(':scope > template[data-line-template]');
	const list = editor.querySelector<HTMLElement>(':scope > [data-lines-list]');
	if (!template || !list) return;
	const row = (template.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
	if (after) after.after(row);
	else list.append(row);
	row.querySelector<HTMLInputElement>('[data-line]')?.focus();
}

document.addEventListener('input', (event) => {
	const editor = (event.target as Element | null)?.closest<HTMLElement>('[data-lines-editor]');
	if (editor && (event.target as Element).matches('[data-line]')) syncLines(editor);
});

document.addEventListener('click', (event) => {
	const target = event.target as Element | null;
	const editor = target?.closest<HTMLElement>('[data-lines-editor]');
	if (!target || !editor) return;
	if (target.closest('[data-lines-add]')) {
		addLine(editor);
		syncLines(editor);
	} else if (target.closest('[data-line-remove]')) {
		const row = target.closest('[data-line-row]')!;
		const text = row.querySelector<HTMLInputElement>('[data-line]')?.value.trim() ?? '';
		const remove = () => {
			const list = row.parentElement;
			if (!list) return;
			// the last row is cleared instead of removed, so there is always one to type in
			if (list.children.length === 1) row.querySelector<HTMLInputElement>('[data-line]')!.value = '';
			else row.remove();
			syncLines(editor);
			editor.dispatchEvent(new Event('input', { bubbles: true }));
		};
		// An empty row goes at once; a row with text asks first.
		if (!text) remove();
		else
			void confirmDialog({
				title: 'Remove this item?',
				message: `"${text}" will be taken off this list. It leaves the website when you save, and nothing changes until then.`,
				confirmLabel: 'Yes, remove',
			}).then((confirmed) => confirmed && remove());
	}
});

// A number written in Bangla digits (the Bangla tab) steps up and down like the English number box: arrows and keys.
function stepBanglaNumber(input: HTMLInputElement, direction: number): void {
	const min = Number(input.dataset.min ?? Number.NEGATIVE_INFINITY);
	const max = Number(input.dataset.max ?? Number.POSITIVE_INFINITY);
	const step = Number(input.dataset.step ?? 1);
	const current = Number(toLatinDigits(input.value).trim());
	const next = input.value.trim() === '' || !Number.isFinite(current) ? (Number.isFinite(min) ? min : 0) : current + direction * step;
	input.value = toBanglaDigits(String(Math.min(max, Math.max(min, next))));
	input.dispatchEvent(new Event('input', { bubbles: true }));
	input.dispatchEvent(new Event('change', { bubbles: true }));
}

document.addEventListener('click', (event) => {
	const button = (event.target as Element | null)?.closest<HTMLButtonElement>('[data-number-step]');
	const input = button?.closest('[data-bangla-number]')?.querySelector<HTMLInputElement>('[data-bangla-digits]');
	if (!button || !input || input.disabled) return;
	event.preventDefault();
	stepBanglaNumber(input, Number(button.dataset.numberStep));
	input.focus();
});

document.addEventListener('keydown', (event) => {
	const input = event.target as HTMLInputElement | null;
	if (!input?.matches?.('[data-bangla-digits]') || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
	event.preventDefault();
	stepBanglaNumber(input, event.key === 'ArrowUp' ? 1 : -1);
});

// Enter in an item starts the next one (instead of saving the whole form).
document.addEventListener('keydown', (event) => {
	const target = event.target as HTMLElement | null;
	if (event.key !== 'Enter' || !target?.matches('[data-line]')) return;
	const editor = target.closest<HTMLElement>('[data-lines-editor]');
	if (!editor) return;
	event.preventDefault();
	if (editor.querySelector(':scope > [data-lines-add]')) addLine(editor, target.closest('[data-line-row]'));
});

/**
 * The arrows on the rows of a list that has an order (fee plans, chambers). The record moves one place among the
 * records of its own kind; the rows are swapped on the page, so the open tab and search stay as they are.
 */
function updateArrows(list: HTMLElement): void {
	const rows = [...list.querySelectorAll<HTMLElement>('[data-record-row]')];
	const lastOfGroup = new Map<string, HTMLElement>();
	const seen = new Set<string>();
	for (const row of rows) {
		const group = row.dataset.group ?? '';
		const up = row.querySelector<HTMLButtonElement>('[data-reorder="up"]');
		if (up) up.disabled = !seen.has(group);
		seen.add(group);
		lastOfGroup.set(group, row);
	}
	for (const row of rows) {
		const down = row.querySelector<HTMLButtonElement>('[data-reorder="down"]');
		if (down) down.disabled = lastOfGroup.get(row.dataset.group ?? '') === row;
	}
}

document.addEventListener('click', async (event) => {
	const button = (event.target as Element | null)?.closest<HTMLButtonElement>('[data-reorder]');
	const row = button?.closest<HTMLElement>('[data-record-row]');
	if (!button || !row || button.disabled) return;
	const direction = button.dataset.reorder === 'up' ? 'up' : 'down';
	button.disabled = true;
	const result = await moveRecord(button.dataset.collection ?? '', button.dataset.id ?? '', direction);
	if (!result.ok) {
		toast(String(result.data.error ?? 'Could not change the order.'));
		updateArrows(row.parentElement!);
		return;
	}
	const sideways = direction === 'up' ? 'previousElementSibling' : 'nextElementSibling';
	let neighbour = row[sideways] as HTMLElement | null;
	while (neighbour && neighbour.dataset.group !== row.dataset.group) neighbour = neighbour[sideways] as HTMLElement | null;
	if (neighbour) {
		if (direction === 'up') neighbour.before(row);
		else neighbour.after(row);
	}
	updateArrows(row.parentElement!);
	row.closest('[data-filter]')?.dispatchEvent(new Event('filter:refresh'));
});

/** An icon chosen from a grid: the hidden list keeps the value, the grid and the button show the icons. */
function initIconPicker(picker: HTMLElement): void {
	if (picker.dataset.ready) return;
	picker.dataset.ready = 'true';
	const select = picker.querySelector<HTMLSelectElement>('select[data-input]');
	const menu = picker.querySelector<HTMLDetailsElement>('[data-icon-menu]');
	const summary = menu?.querySelector<HTMLElement>('summary');
	const current = picker.querySelector<HTMLElement>('[data-icon-current]');
	const name = picker.querySelector<HTMLElement>('[data-icon-name]');
	const hint = picker.querySelector<HTMLElement>('[data-icon-hint]');
	if (!select || !menu || !summary || !current || !name) return;
	const options = [...picker.querySelectorAll<HTMLButtonElement>('[data-icon-option]')];
	const chosen = () => options.find((option) => option.dataset.value === select.value) ?? options[0];
	const label = picker.querySelector('span')?.textContent?.replace(/\s*\*$/, '') ?? 'Icon';
	const show = () => {
		const icon = chosen();
		if (!icon) return;
		options.forEach((option) => option.setAttribute('aria-pressed', String(option === icon)));
		current.innerHTML = icon.querySelector('svg')?.outerHTML ?? '';
		name.textContent = icon.title;
		summary.title = icon.title;
		summary.setAttribute('aria-label', `${label}: ${icon.title}. Choose an icon`);
		if (hint) hint.textContent = icon.title;
	};
	const close = () => {
		menu.open = false;
		summary.focus();
	};
	show();
	options.forEach((option, index) => {
		option.addEventListener('click', () => {
			select.value = option.dataset.value ?? '';
			select.dispatchEvent(new Event('input', { bubbles: true }));
			select.dispatchEvent(new Event('change', { bubbles: true }));
			show();
			close();
		});
		// The name of the icon under the pointer (or the keyboard) shows at the bottom of the panel.
		const preview = () => hint && (hint.textContent = option.title);
		option.addEventListener('mouseenter', preview);
		option.addEventListener('focus', preview);
		option.addEventListener('keydown', (event) => {
			const columns = getComputedStyle(option.parentElement!).gridTemplateColumns.split(' ').length || 6;
			const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[event.key];
			if (!step) return;
			event.preventDefault();
			options[Math.min(options.length - 1, Math.max(0, index + step))]?.focus();
		});
	});
	picker.querySelector('[data-icon-grid]')?.addEventListener('mouseleave', () => hint && (hint.textContent = chosen()?.title ?? ''));
	// On open, the chosen icon is in view and has the focus, so the arrow keys start from it.
	menu.addEventListener('toggle', () => {
		if (!menu.open) return;
		// The panel opens upward when there is no room for it below (near the bottom of the screen) but there is above.
		const panel = picker.querySelector<HTMLElement>('[data-icon-panel]');
		if (panel) {
			delete menu.dataset.up;
			const room = 12;
			const box = summary.getBoundingClientRect();
			const height = panel.offsetHeight + 8;
			if (box.bottom + height > window.innerHeight - room && box.top - height > room) menu.dataset.up = '';
		}
		const icon = chosen();
		icon?.scrollIntoView({ block: 'nearest' });
		if (document.activeElement === summary) icon?.focus({ preventScroll: true });
	});
	document.addEventListener('click', (event) => {
		if (menu.open && !menu.contains(event.target as Node)) menu.open = false;
	});
	menu.addEventListener('keydown', (event) => {
		if (event.key === 'Escape' && menu.open) {
			event.preventDefault();
			close();
		}
	});
}

/**
 * The rich text editors. Their code is loaded only on a form that has one, so the other dashboard pages stay light.
 * Until it arrives each field is a plain text box holding the same value.
 */
function initRichText(root: ParentNode): void {
	if (!root.querySelector('[data-rich-editor]')) return;
	import('./rich-editor')
		.then(({ initRichEditors }) => initRichEditors(root))
		.catch(() => toast('The text editor could not load. You can still type in the plain text boxes.', 'error'));
}

function initNested(root: ParentNode): void {
	root.querySelectorAll<HTMLElement>('[data-icon-picker]').forEach(initIconPicker);
	root.querySelectorAll<HTMLElement>('[data-field][data-type="image"]').forEach(initImageField);
	root.querySelectorAll<HTMLElement>('[data-field][data-type="repeater"]').forEach((field) => initRepeater(repeaterOf(field)));
	initRichText(root);
}

/** Text that is empty once the editor markup (an empty <p></p>) is taken away. */
const isBlank = (value: unknown): boolean => typeof value !== 'string' || value.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim() === '';
const hasText = (value: unknown): boolean =>
	typeof value === 'string' ? !isBlank(value) : Array.isArray(value) ? value.some(hasText) : typeof value === 'object' && value !== null ? Object.values(value).some(hasText) : false;

/** The English values with every empty text filled from the Bangla (a record written only in Bangla still has its text). */
function fillFromBangla(english: unknown, bangla: unknown): unknown {
	if (typeof english === 'string') return isBlank(english) && typeof bangla === 'string' && !isBlank(bangla) ? bangla : english;
	if (Array.isArray(english)) return Array.isArray(bangla) && english.length === 0 ? bangla : english.map((item, index) => fillFromBangla(item, Array.isArray(bangla) ? bangla[index] : undefined));
	if (typeof english === 'object' && english !== null && typeof bangla === 'object' && bangla !== null) {
		const out: Record<string, unknown> = { ...(english as Record<string, unknown>) };
		for (const key of Object.keys(out)) out[key] = fillFromBangla(out[key], (bangla as Record<string, unknown>)[key]);
		return out;
	}
	return english;
}

/** The Bangla rows of a new record follow the English ones (one Bangla row per English section, card or item). */
function matchBanglaRows(form: HTMLFormElement, bangla: HTMLElement): void {
	for (const wrapper of fieldsIn(bangla).filter((field) => field.dataset.type === 'repeater')) {
		const english = fieldsIn(form).find((field) => field.dataset.type === 'repeater' && field.dataset.key === wrapper.dataset.key);
		if (!english) continue;
		const repeater = repeaterOf(wrapper);
		const list = repeater.querySelector<HTMLElement>(':scope > [data-items]');
		const template = repeater.querySelector<HTMLTemplateElement>(':scope > template');
		if (!list || !template) continue;
		const want = itemsOf(english).length;
		while (itemsOf(wrapper).length < want) {
			const item = (template.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
			list.append(item);
			initNested(item);
		}
		while (itemsOf(wrapper).length > want) itemsOf(wrapper).at(-1)?.remove();
		renumber(repeater);
	}
}

/** Where a field sits in its form: its keys and row numbers from `root` (the same in the English and Bangla panels). */
function fieldPath(field: HTMLElement, root: Element): string {
	const parts: string[] = [];
	for (let element: HTMLElement | null = field; element && element !== root; element = element.parentElement) {
		if (element.matches('[data-field]')) parts.unshift(element.dataset.key ?? '');
		else if (element.matches('[data-item]')) parts.unshift(String([...(element.parentElement?.children ?? [])].indexOf(element)));
	}
	return parts.join('/');
}

/** Copies one field's value into the same field of the other panel (a picture with its preview, a yes/no, a box). */
function copyFieldValue(from: HTMLElement, to: HTMLElement): void {
	if (from.dataset.type === 'image') {
		for (const part of ['src', 'alt', 'width', 'height']) {
			const target = to.querySelector<HTMLInputElement>(`[data-image-${part}]`);
			const source = from.querySelector<HTMLInputElement>(`[data-image-${part}]`);
			if (target && source) target.value = source.value;
		}
		to.querySelector('[data-image-src]')?.dispatchEvent(new Event('input', { bubbles: true }));
		return;
	}
	const source = from.querySelector<HTMLInputElement | HTMLSelectElement>('[data-input]');
	const target = to.querySelector<HTMLInputElement | HTMLSelectElement>('[data-input]');
	if (!source || !target) return;
	if (source instanceof HTMLInputElement && source.type === 'checkbox' && target instanceof HTMLInputElement) target.checked = source.checked;
	// A number in the Bangla tab is shown in Bangla digits (৫); the English tab keeps plain digits.
	else if (target.hasAttribute('data-bangla-digits')) target.value = toBanglaDigits(source.value);
	else if (source.hasAttribute('data-bangla-digits')) target.value = toLatinDigits(source.value);
	else target.value = source.value;
}

/**
 * On a new record the fields that are the same in both languages (a picture, a price, a rating) are in both panels.
 * When the tab changes (and before saving) the panel left behind passes its values to the other, so both agree.
 */
function copySharedFields(form: HTMLFormElement, bangla: HTMLElement, toBangla: boolean): void {
	const english = new Map(
		[...form.querySelectorAll<HTMLElement>('[data-field]')].filter((field) => !bangla.contains(field)).map((field) => [fieldPath(field, form), field]),
	);
	for (const copy of bangla.querySelectorAll<HTMLElement>('[data-field][data-shared]:not([data-type="group"])')) {
		const original = english.get(fieldPath(copy, bangla));
		if (!original) continue;
		if (toBangla) copyFieldValue(original, copy);
		else copyFieldValue(copy, original);
	}
}

/** The hospital charge and the net amount, shown under a payment form as the hospital and the amount change. */
function initChargePreview(form: HTMLFormElement): void {
	const raw = form.dataset.chargeRules;
	const box = form.querySelector<HTMLElement>('[data-charge-preview]');
	if (!raw || !box) return;
	const rules = JSON.parse(raw) as Record<string, { type: string; value: number; currency: string }>;
	const source = form.querySelector<HTMLSelectElement>('[data-field][data-key="source"] [data-input]');
	const amount = form.querySelector<HTMLInputElement>('[data-field][data-key="amount"] [data-input]');
	if (!source || !amount) return;
	const empty = box.querySelector<HTMLElement>('[data-charge-empty]')!;
	const line = box.querySelector<HTMLElement>('[data-charge-line]')!;
	const charge = box.querySelector<HTMLElement>('[data-charge-amount]')!;
	const net = box.querySelector<HTMLElement>('[data-charge-net]')!;
	const show = (value: number, sign: string) => `${sign}${value.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 })}`;
	const update = () => {
		const collected = Number(amount.value);
		const rule = rules[source.value];
		const ready = Boolean(rule) && amount.value.trim() !== '' && Number.isFinite(collected) && collected > 0;
		empty.hidden = ready;
		line.hidden = !ready;
		if (!ready || !rule) return;
		const taken = chargeFor({ type: rule.type as ChargeType, value: rule.value }, collected);
		charge.textContent = show(taken, rule.currency);
		net.textContent = show(netOf(collected, taken), rule.currency);
		net.dataset.negative = collected < taken ? 'true' : 'false';
	};
	form.addEventListener('input', update);
	form.addEventListener('change', update);
	update();
}

/**
 * A new collection: leaving the phone box asks GET /api/collections/lookup and fills the name, the chamber and the date
 * when those boxes have not been typed in. Amount and note stay as they are. dateText is not a field.
 */
function initCollectionLookup(form: HTMLFormElement): void {
	if (form.dataset.method !== 'POST' || !form.dataset.action?.endsWith('/payments')) return;
	const phone = form.querySelector<HTMLInputElement>('[data-field][data-key="patientPhone"] [data-input]');
	const name = form.querySelector<HTMLInputElement>('[data-field][data-key="patientName"] [data-input]');
	const date = form.querySelector<HTMLInputElement>('[data-field][data-key="date"] [data-input]');
	const chamber = form.querySelector<HTMLSelectElement>('[data-field][data-key="source"] [data-input]');
	if (!phone || !name || !date || !chamber) return;
	const backendUrl = document.querySelector<HTMLElement>('[data-backend-url]')?.dataset.backendUrl ?? '';
	if (!backendUrl) return;
	setBackendUrl(backendUrl);
	const edited = new Set<string>();
	let applying = false;
	let request = 0;
	const mark = (key: string) => {
		if (!applying) edited.add(key);
	};
	name.addEventListener('input', () => mark('patientName'));
	date.addEventListener('input', () => mark('date'));
	chamber.addEventListener('change', () => mark('source'));
	const fill = (input: HTMLInputElement | HTMLSelectElement, key: string, value: string | null | undefined) => {
		if (!value || edited.has(key) || input.disabled) return;
		if (input instanceof HTMLSelectElement && ![...input.options].some((option) => option.value === value)) return;
		if (input.value === value) return;
		input.value = value;
		input.dispatchEvent(new Event('input', { bubbles: true }));
		input.dispatchEvent(new Event('change', { bubbles: true }));
	};
	const look = async () => {
		const typed = phone.value.trim();
		if (typed.replace(/\D/g, '').length < 10 || !liveToken()) return;
		const mine = ++request;
		try {
			const found = await lookupCollection(typed);
			if (mine !== request || !form.isConnected) return;
			applying = true;
			fill(name, 'patientName', found.patientName);
			fill(phone, 'patientPhone', found.patientPhone);
			fill(date, 'date', found.date);
			fill(chamber, 'source', found.chamberId);
		} catch {
			// An unknown number leaves the boxes as they are.
		} finally {
			applying = false;
		}
	};
	phone.addEventListener('change', () => {
		if (!applying) void look();
	});
	form.addEventListener('submit', () => {
		request += 1;
	});
}

function initForm(form: HTMLFormElement): void {
	initNested(form);
	initChargePreview(form);
	initCollectionLookup(form);
	// A new record has its Bangla fields on the page too: the tabs switch between them, and one save adds both.
	const englishPanel = form.querySelector<HTMLElement>(':scope > [data-en-panel]');
	const banglaPanel = form.querySelector<HTMLElement>(':scope > [data-bn-panel]');
	const localTabs = [...document.querySelectorAll<HTMLAnchorElement>('[data-language-tab][data-local-tab]')];
	// The lists of a new record (sections, cards) are one list in two languages: a row added, removed or moved in one tab
	// is added, removed or moved in the other, so the rows always belong together.
	if (englishPanel && banglaPanel) {
		form.addEventListener('rowop', (event) => {
			const source = event.target as HTMLElement;
			if (!source.matches('[data-repeater]') || source.closest('[data-item]')) return; // rows inside a row are not paired
			const key = source.closest<HTMLElement>('[data-field]')?.dataset.key;
			const fromBangla = banglaPanel.contains(source);
			// The English fields are the form's own; the Bangla panel is a scope of its own.
			const counterpart = fieldsIn(fromBangla ? form : banglaPanel).find((field) => field.dataset.type === 'repeater' && field.dataset.key === key);
			if (!counterpart) return;
			const list = repeaterOf(counterpart);
			const { op, index = 0, to = 0 } = (event as CustomEvent<{ op: 'add' | 'remove' | 'move'; index?: number; to?: number }>).detail;
			const rows = [...list.querySelectorAll<HTMLElement>(':scope > [data-items] > [data-item]')];
			if (op === 'add') appendRow(list);
			else if (op === 'remove') rows[index]?.remove();
			else if (rows[index] && rows[to]) (to < index ? rows[to]!.before(rows[index]!) : rows[to]!.after(rows[index]!));
			renumber(list);
			dirty = true;
		});
	}
	let dirty = false;
	let shown = 'en';
	const showLanguage = (code: string) => {
		if (!englishPanel || !banglaPanel || code === shown) return;
		if (code === 'bn') matchBanglaRows(form, banglaPanel);
		copySharedFields(form, banglaPanel, code === 'bn');
		shown = code;
		englishPanel.hidden = code === 'bn';
		banglaPanel.hidden = code !== 'bn';
		for (const tab of localTabs) {
			const active = tab.dataset.languageTab === code;
			tab.setAttribute('aria-selected', String(active));
			tab.classList.toggle('bg-brand', active);
			tab.classList.toggle('font-medium', active);
			tab.classList.toggle('text-surface', active);
			tab.classList.toggle('text-ink', !active);
			tab.classList.toggle('hover:bg-mist/60', !active);
		}
	};
	localTabs.forEach((tab) =>
		tab.addEventListener('click', (event) => {
			event.preventDefault();
			showLanguage(tab.dataset.languageTab ?? 'en');
		}),
	);
	form.addEventListener('input', () => (dirty = true));
	window.addEventListener('beforeunload', (event) => {
		if (dirty) event.preventDefault();
	});

	form.addEventListener('submit', async (event) => {
		event.preventDefault();
		clearErrors(form);
		const submit = form.querySelector<HTMLButtonElement>('[data-save]')!;
		const label = submit.textContent;
		submit.disabled = true;
		submit.textContent = 'Saving...';

		const method = form.dataset.method ?? 'POST';
		const action = form.dataset.action ?? '';
		const newCollection = method === 'POST' && action.endsWith('/payments');
		const editedCollection = form.dataset.backendCollection === 'true' ? action.match(/\/payments\/([^/?]+)$/)?.[1] : undefined;
		if (banglaPanel) {
			matchBanglaRows(form, banglaPanel);
			// The shared fields of the open tab are the ones last changed: the other panel takes them.
			copySharedFields(form, banglaPanel, shown === 'en');
		}
		const bangla = banglaPanel ? readScope(banglaPanel) : undefined;
		const english = bangla ? (fillFromBangla(readScope(form), bangla) as Record<string, unknown>) : readScope(form);
		let result = await saveCollection(newCollection || Boolean(editedCollection), editedCollection ? decodeURIComponent(editedCollection) : null, english);
		if (!result) result = await api(method, form.dataset.action!, english);
		const newId = result.ok ? (result.data as { id?: unknown }).id : undefined;
		if (result.ok && bangla && hasText(bangla) && typeof newId === 'string') {
			const saved = await api('PUT', `${form.dataset.action!}/${encodeURIComponent(newId)}?lang=bn`, bangla);
			if (!saved.ok) {
				// The record is added; its Bangla tab opens so nothing typed is lost from view.
				dirty = false;
				flash(`${form.dataset.savedMessage ?? 'Saved.'} The Bangla could not be saved: ${String(saved.data.error ?? 'please try again')}.`);
				goTo(`${form.dataset.action!.replace(/^\/api\/admin\//, '/dashboard/')}/${encodeURIComponent(newId)}?lang=bn`);
				return;
			}
		}
		submit.disabled = false;
		submit.textContent = label;

		if (result.ok) {
			dirty = false;
			flash(form.dataset.savedMessage ?? 'Saved.');
			const next = form.dataset.afterSave;
			if (next === 'reload') window.location.reload();
			else {
				const openTab = form.querySelector<HTMLElement>('[data-settings-tab][aria-selected="true"]')?.dataset.settingsTab;
				let dest = openTab && next?.includes('section=social') && !next.includes('tab=') ? `${next}&tab=${encodeURIComponent(openTab)}` : next;
				if (dest && new URLSearchParams(window.location.search).get('lang') === 'bn' && !dest.includes('lang=')) dest += `${dest.includes('?') ? '&' : '?'}lang=bn`;
				goTo(dest ?? '/dashboard');
			}
			return;
		}
		const errors = result.data.errors as Record<string, string> | undefined;
		if (errors) {
			// The missing parts (a picture, a date) are on the English side.
			if (banglaPanel && !banglaPanel.hidden) showLanguage('en');
			const first = showErrors(form, errors);
			if (first) revealField(first);
			first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
			toast('Please fix the highlighted fields.', 'error');
		} else {
			toast(String(result.data.error ?? 'Could not save.'), 'error');
		}
	});
}

// ---------------------------------------------------------------------------
// Sidebar collapse (remembered between visits)
// ---------------------------------------------------------------------------

const SIDEBAR_KEY = 'dr-sidebar';

function initSidebarToggle(): void {
	const buttons = document.querySelectorAll<HTMLButtonElement>('[data-sidebar-toggle]');
	const apply = (collapsed: boolean) => {
		document.documentElement.dataset.sidebar = collapsed ? 'collapsed' : 'open';
		buttons.forEach((button) => {
			button.setAttribute('aria-expanded', String(!collapsed));
			button.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
			button.title = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
		});
	};
	apply(document.documentElement.dataset.sidebar === 'collapsed');
	buttons.forEach((button) =>
		button.addEventListener('click', () => {
			const collapsed = document.documentElement.dataset.sidebar !== 'collapsed';
			apply(collapsed);
			try {
				localStorage.setItem(SIDEBAR_KEY, collapsed ? 'collapsed' : 'open');
			} catch {
				/* not remembered */
			}
		}),
	);
}

// ---------------------------------------------------------------------------
// Phone menu drawer
// ---------------------------------------------------------------------------

function initMobileDrawer(): void {
	const drawer = document.querySelector<HTMLDialogElement>('[data-mobile-drawer]');
	const openButton = document.querySelector<HTMLButtonElement>('[data-mobile-menu-open]');
	if (!drawer || !openButton) return;

	const close = () => {
		if (drawer.open) drawer.close();
	};
	openButton.addEventListener('click', () => {
		if (!drawer.open) drawer.showModal();
		drawer.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
	});
	drawer.querySelector('[data-mobile-menu-close]')?.addEventListener('click', close);
	// A tap on the dimmed page (the dialog's backdrop) closes it.
	drawer.addEventListener('click', (event) => {
		if (event.target === drawer) close();
	});
	drawer.addEventListener('click', (event) => {
		if ((event.target as HTMLElement).closest('a[href]')) close();
	});
	// The desktop sidebar takes over from the drawer at the large breakpoint.
	window.matchMedia('(min-width: 64rem)').addEventListener('change', (event) => {
		if (event.matches) close();
	});
}

// ---------------------------------------------------------------------------
// Menu scroll position: on a short window the menu scrolls, and each page load would reset it.
// ---------------------------------------------------------------------------

const NAV_SCROLL_KEY = 'dr-nav-scroll';

function initNavScroll(): void {
	const nav = document.querySelector<HTMLElement>('[data-dashboard-sidebar] [data-dashboard-nav]');
	if (!nav) return;
	// The menu already put itself back where it was before the first paint (see DashboardNav); only remember it here.
	nav.addEventListener('scroll', () => {
		try {
			sessionStorage.setItem(NAV_SCROLL_KEY, String(nav.scrollTop));
		} catch {
			/* ignore */
		}
	}, { passive: true });
}

// ---------------------------------------------------------------------------

// A page drawn ahead of time (hovering or pressing a menu link) runs this script before it is shown. The pending trip and
// the saved message belong to the moment it is really opened, so they wait until then (and run again after Back).
const arrive = () => {
	if (!finishPendingRedirect()) showFlash();
};
if ((document as Document & { prerendering?: boolean }).prerendering) document.addEventListener('prerenderingchange', arrive, { once: true });
else arrive();
window.addEventListener('pageshow', (event) => {
	if (event.persisted) arrive();
});
initDeleteButtons();
initSidebarToggle();
initNavScroll();
initMobileDrawer();
document.querySelectorAll<HTMLFormElement>('form[data-content-form]').forEach(initForm);
// Lets tests (and anything else) know the page's buttons are now live.
document.documentElement.dataset.dashboardReady = '';
