<script lang="ts">
	import { onMount } from 'svelte';

	interface DemoRegistration {
		id: string;
		name: string;
		phone: string;
		email: string;
		createdAt: string;
	}

	const LIMIT = 10;

	let checking = $state(true);
	let authed = $state(false);
	let loading = $state(false);
	let deletingId = $state('');
	let items = $state<DemoRegistration[]>([]);
	let page = $state(1);
	let total = $state(0);
	let totalPages = $state(1);

	let phoneNumber = $state('');
	let password = $state('');
	let showPassword = $state(false);
	let loginError = $state('');
	let listError = $state('');

	async function loadRegistrations(targetPage = page) {
		loading = true;
		listError = '';
		try {
			const res = await fetch(`/api/demo-registrations?page=${targetPage}&limit=${LIMIT}`, { cache: 'no-store' });
			if (res.status === 401) {
				authed = false;
				items = [];
				return;
			}
			const data = (await res.json().catch(() => ({}))) as {
				items?: DemoRegistration[];
				meta?: { page: number; limit: number; total: number; totalPages: number };
				error?: string;
			};
			if (!res.ok) {
				authed = true;
				listError = data.error || 'Could not load demo registrations.';
				return;
			}
			authed = true;
			items = Array.isArray(data.items) ? data.items : [];
			page = data.meta?.page ?? targetPage;
			total = data.meta?.total ?? items.length;
			totalPages = data.meta?.totalPages ?? Math.max(1, Math.ceil(total / LIMIT));
		} catch {
			listError = 'Network error while loading registrations.';
		} finally {
			loading = false;
			checking = false;
		}
	}

	async function handleLogin(event: SubmitEvent) {
		event.preventDefault();
		loginError = '';
		if (!phoneNumber.trim() || !password) {
			loginError = 'Please enter your phone number and password.';
			return;
		}
		loading = true;
		try {
			const res = await fetch('/api/admin-login', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ phoneNumber: phoneNumber.trim(), password }),
			});
			const data = (await res.json().catch(() => ({}))) as { error?: string };
			if (!res.ok) {
				loginError = data.error || 'Invalid credentials.';
				return;
			}
			phoneNumber = '';
			password = '';
			showPassword = false;
			await loadRegistrations();
		} catch {
			loginError = 'Unable to connect right now.';
		} finally {
			loading = false;
		}
	}

	async function handleDelete(id: string) {
		if (!id || deletingId) return;
		deletingId = id;
		listError = '';
		try {
			const res = await fetch(`/api/demo-registrations?id=${encodeURIComponent(id)}`, {
				method: 'DELETE',
			});
			if (res.status === 401) {
				authed = false;
				items = [];
				return;
			}
			if (!res.ok) {
				const data = (await res.json().catch(() => ({}))) as { error?: string };
				listError = data.error || 'Could not delete registration.';
				return;
			}
			const nextPage = items.length === 1 && page > 1 ? page - 1 : page;
			await loadRegistrations(nextPage);
		} catch {
			listError = 'Network error while deleting registration.';
		} finally {
			deletingId = '';
		}
	}

	async function handleLogout() {
		await fetch('/api/admin-logout', { method: 'POST' }).catch(() => {});
		authed = false;
		items = [];
		phoneNumber = '';
		password = '';
		showPassword = false;
		loginError = '';
	}

	function formatDate(iso: string): string {
		if (!iso) return '-';
		const date = new Date(iso);
		if (Number.isNaN(date.getTime())) return iso;
		return date.toLocaleString('en-GB', {
			day: '2-digit',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
		});
	}

	function csvCell(value: string): string {
		const safe = value.replace(/"/g, '""');
		return /[",\n\r]/.test(safe) ? `"${safe}"` : safe;
	}

	function downloadCsv() {
		if (items.length === 0) return;
		const headers = ['#', "Doctor's Name", 'Phone Number', 'Email Address', 'Submitted'];
		const rows = items.map((item, idx) => [
			String(idx + 1),
			item.name || '',
			item.phone || '',
			item.email || '',
			formatDate(item.createdAt),
		]);
		const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
		const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		const today = new Date().toISOString().slice(0, 10);
		a.href = url;
		a.download = `doccloser-demo-leads-${today}.csv`;
		document.body.appendChild(a);
		a.click();
		a.remove();
		URL.revokeObjectURL(url);
	}

	onMount(() => {
		void loadRegistrations();
	});
</script>

{#if checking}
	<div class="flex min-h-dvh items-center justify-center px-4">
		<p class="text-sm text-muted">Loading...</p>
	</div>
{:else if !authed}
	<div class="flex min-h-dvh items-center justify-center px-3 py-8 xs:px-4 sm:py-12">
		<div class="w-full max-w-md rounded-2xl border border-card-border/40 bg-white p-5 shadow-sm xs:p-6 sm:rounded-3xl sm:p-8">
			<div class="flex items-center justify-between gap-3">
				<img src="/drlogo.webp" alt="DocCloser" width="520" height="173" class="h-9 w-auto sm:h-10" />
				<a
					href="/"
					class="rounded-full border border-line px-3.5 py-1.5 text-xs font-semibold text-muted no-underline transition hover:bg-surface hover:text-ink"
				>
					← Home
				</a>
			</div>

			<div class="mt-6">
				<span class="inline-flex rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand uppercase">
					Admin Access
				</span>
				<h1 class="mt-2 font-display text-2xl font-semibold text-ink">Sign In</h1>
				<p class="mt-1 text-sm text-muted">Log in to view and download 7-Day Free Demo registrations.</p>
			</div>

			<form onsubmit={handleLogin} class="mt-6 space-y-4" autocomplete="off" novalidate>
				<div>
					<label for="admin-phone" class="mb-1.5 block text-sm font-medium text-ink">Phone Number</label>
					<input
						id="admin-phone"
						name="doccloser_phone"
						type="tel"
						inputmode="numeric"
						maxlength="11"
						required
						autocomplete="off"
						placeholder="017XXXXXXXX"
						value={phoneNumber}
						oninput={(e) => {
							const cleaned = e.currentTarget.value.replace(/\D/g, '').slice(0, 11);
							phoneNumber = cleaned;
							e.currentTarget.value = cleaned;
						}}
						class="w-full rounded-xl border border-card-border/50 bg-surface/40 px-4 py-3 text-sm text-ink outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15"
					/>
				</div>

				<div>
					<label for="admin-pass" class="mb-1.5 block text-sm font-medium text-ink">Password</label>
					<div class="relative">
						<input
							id="admin-pass"
							name="doccloser_pass"
							type={showPassword ? 'text' : 'password'}
							required
							autocomplete="new-password"
							placeholder="Enter your password"
							bind:value={password}
							class="w-full rounded-xl border border-card-border/50 bg-surface/40 py-3 pr-12 pl-4 text-sm text-ink outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15"
						/>
						<button
							type="button"
							onclick={() => (showPassword = !showPassword)}
							aria-label={showPassword ? 'Hide password' : 'Show password'}
							aria-pressed={showPassword}
							class="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted transition hover:text-brand"
						>
							{#if showPassword}
								<svg aria-hidden="true" viewBox="0 0 24 24" class="size-5 fill-none stroke-current" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
									<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
									<path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
									<path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
									<line x1="2" y1="2" x2="22" y2="22" />
								</svg>
							{:else}
								<svg aria-hidden="true" viewBox="0 0 24 24" class="size-5 fill-none stroke-current" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
									<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
									<circle cx="12" cy="12" r="3" />
								</svg>
							{/if}
						</button>
					</div>
				</div>

				{#if loginError}
					<p role="alert" class="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
						{loginError}
					</p>
				{/if}

				<button
					type="submit"
					disabled={loading}
					class="inline-flex w-full items-center justify-center rounded-full bg-brand px-6 py-3 text-sm font-semibold text-surface transition hover:bg-brand/90 disabled:opacity-60"
				>
					{loading ? 'Signing in...' : 'Sign In'}
				</button>
			</form>
		</div>
	</div>
{:else}
	<div class="min-h-dvh px-3 py-4 xs:px-4 sm:px-6 sm:py-8 lg:px-8">
		<div class="mx-auto max-w-7xl">
			<header class="rounded-2xl border border-card-border/40 bg-white p-3 shadow-sm xs:p-4 sm:rounded-3xl sm:px-6 sm:py-4">
				<div class="flex flex-wrap items-center justify-between gap-3">
					<div class="flex min-w-0 items-center gap-4">
						<a href="/" class="flex shrink-0 items-center no-underline" aria-label="DocCloser home">
							<img src="/drlogo.webp" alt="DocCloser" width="520" height="173" class="h-8 w-auto xs:h-9 sm:h-10" />
						</a>
						<div class="hidden min-w-0 border-l border-line pl-4 sm:block">
							<h1 class="m-0 font-display text-lg leading-tight font-semibold text-ink lg:text-xl">
								Book 7-Day Free Demo List
							</h1>
							<p class="mt-0.5 text-xs text-muted">Total registrations: {total}</p>
						</div>
					</div>

					<div class="flex shrink-0 items-center gap-1.5 xs:gap-2 sm:gap-2.5">
						<button
							type="button"
							onclick={downloadCsv}
							disabled={items.length === 0}
							class="hidden items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-surface transition hover:bg-brand/90 disabled:opacity-50 sm:inline-flex"
						>
							<svg aria-hidden="true" viewBox="0 0 24 24" class="size-4 fill-none stroke-current" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
								<polyline points="7 10 12 15 17 10" />
								<line x1="12" y1="15" x2="12" y2="3" />
							</svg>
							<span>Download CSV</span>
						</button>
						<button
							type="button"
							onclick={() => void loadRegistrations()}
							disabled={loading}
							aria-label="Refresh"
							title="Refresh"
							class="inline-flex size-9 items-center justify-center gap-1.5 rounded-full border border-line bg-white text-xs font-semibold text-ink transition hover:bg-surface disabled:opacity-60 sm:size-auto sm:px-4 sm:py-2"
						>
							<svg aria-hidden="true" viewBox="0 0 24 24" class:animate-spin={loading} class="size-4 fill-none stroke-current" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M21 12a9 9 0 1 1-2.64-6.36" />
								<polyline points="21 3 21 9 15 9" />
							</svg>
							<span class="hidden sm:inline">{loading ? 'Refreshing...' : 'Refresh'}</span>
						</button>
						<a
							href="/"
							aria-label="Home"
							title="Home"
							class="inline-flex size-9 items-center justify-center gap-1.5 rounded-full border border-line bg-white text-xs font-semibold text-ink no-underline transition hover:bg-surface sm:size-auto sm:px-4 sm:py-2"
						>
							<svg aria-hidden="true" viewBox="0 0 24 24" class="size-4 fill-none stroke-current" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M3 10.5 12 3l9 7.5" />
								<path d="M5 9.5V21h14V9.5" />
								<path d="M10 21v-6h4v6" />
							</svg>
							<span class="hidden sm:inline">Home</span>
						</a>
						<button
							type="button"
							onclick={handleLogout}
							aria-label="Logout"
							title="Logout"
							class="inline-flex size-9 items-center justify-center gap-1.5 rounded-full border border-red-200 bg-red-50 text-xs font-semibold text-red-700 transition hover:bg-red-100 sm:size-auto sm:px-4 sm:py-2"
						>
							<svg aria-hidden="true" viewBox="0 0 24 24" class="size-4 fill-none stroke-current" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
								<polyline points="16 17 21 12 16 7" />
								<line x1="21" y1="12" x2="9" y2="12" />
							</svg>
							<span class="hidden sm:inline">Logout</span>
						</button>
					</div>
				</div>

				<div class="mt-3 flex items-center justify-between gap-3 rounded-xl bg-surface/70 py-2.5 pr-2.5 pl-3.5 sm:hidden">
					<div class="min-w-0">
						<h1 class="m-0 truncate text-sm leading-tight font-semibold text-ink">7-Day Free Demo List</h1>
						<p class="m-0 mt-0.5 text-xs text-muted">
							<span class="font-semibold tabular-nums text-brand">{total}</span> registrations
						</p>
					</div>
					<button
						type="button"
						onclick={downloadCsv}
						disabled={items.length === 0}
						class="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand px-3.5 py-2 text-xs font-semibold text-surface shadow-sm transition hover:bg-brand/90 disabled:opacity-50"
					>
						<svg aria-hidden="true" viewBox="0 0 24 24" class="size-4 fill-none stroke-current" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
							<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
							<polyline points="7 10 12 15 17 10" />
							<line x1="12" y1="15" x2="12" y2="3" />
						</svg>
						<span>CSV</span>
					</button>
				</div>
			</header>

			<main class="mt-4 rounded-2xl border border-card-border/40 bg-white p-3 shadow-sm xs:p-4 sm:mt-6 sm:rounded-3xl sm:p-6">
				{#if listError}
					<p role="alert" class="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
						{listError}
					</p>
				{/if}

				{#if loading && items.length === 0}
					<p class="py-12 text-center text-sm text-muted">Loading registrations...</p>
				{:else if items.length === 0}
					<p class="py-12 text-center text-sm text-muted">No demo registrations found yet.</p>
				{:else}
					<!-- Tablet (768px) and up: table -->
					<div class="hidden overflow-x-auto rounded-2xl border border-line md:block">
						<table class="w-full border-collapse text-left text-sm">
							<thead class="bg-surface/70 text-xs font-semibold tracking-wide text-brand uppercase">
								<tr>
									<th class="px-3 py-3 lg:px-4">#</th>
									<th class="px-3 py-3 lg:px-4">Doctor's Name</th>
									<th class="px-3 py-3 lg:px-4">Phone Number</th>
									<th class="px-3 py-3 lg:px-4">Email Address</th>
									<th class="px-3 py-3 lg:px-4">Submitted</th>
									<th class="px-3 py-3 text-right lg:px-4">Action</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-line bg-white">
								{#each items as item, idx (item.id)}
									<tr class="hover:bg-surface/35">
										<td class="px-3 py-3 tabular-nums text-muted lg:px-4">{(page - 1) * LIMIT + idx + 1}</td>
										<td class="max-w-[12rem] truncate px-3 py-3 font-medium text-ink lg:max-w-none lg:px-4">{item.name || '-'}</td>
										<td class="px-3 py-3 whitespace-nowrap tabular-nums text-ink-deep lg:px-4">{item.phone || '-'}</td>
										<td class="max-w-[13rem] truncate px-3 py-3 text-muted lg:max-w-none lg:px-4" title={item.email}>{item.email || '-'}</td>
										<td class="px-3 py-3 text-xs whitespace-nowrap tabular-nums text-muted lg:px-4">{formatDate(item.createdAt)}</td>
										<td class="px-3 py-3 text-right lg:px-4">
											<button
												type="button"
												onclick={() => void handleDelete(item.id)}
												disabled={deletingId === item.id}
												class="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold whitespace-nowrap text-red-700 transition hover:bg-red-100 disabled:opacity-50"
											>
												{deletingId === item.id ? 'Deleting...' : 'Delete'}
											</button>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>

					<!-- Below 768px: cards -->
					<ul class="m-0 list-none space-y-3 p-0 md:hidden">
						{#each items as item, idx (item.id)}
							<li class="rounded-2xl border border-line bg-white p-3.5 xs:p-4">
								<div class="flex items-start justify-between gap-3">
									<div class="flex min-w-0 items-center gap-2.5">
										<span class="grid size-7 shrink-0 place-items-center rounded-full bg-brand/10 text-xs font-semibold tabular-nums text-brand">
											{(page - 1) * LIMIT + idx + 1}
										</span>
										<p class="m-0 truncate text-sm font-semibold text-ink">{item.name || '-'}</p>
									</div>
									<button
										type="button"
										onclick={() => void handleDelete(item.id)}
										disabled={deletingId === item.id}
										class="shrink-0 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
									>
										{deletingId === item.id ? 'Deleting...' : 'Delete'}
									</button>
								</div>
								<dl class="m-0 mt-3 grid gap-2 border-t border-line pt-3 text-xs">
									<div class="flex items-baseline justify-between gap-3">
										<dt class="shrink-0 text-muted">Phone</dt>
										<dd class="m-0 tabular-nums text-ink-deep">
											{#if item.phone}
												<a href={`tel:${item.phone}`} class="text-ink-deep no-underline">{item.phone}</a>
											{:else}
												-
											{/if}
										</dd>
									</div>
									<div class="flex items-baseline justify-between gap-3">
										<dt class="shrink-0 text-muted">Email</dt>
										<dd class="m-0 min-w-0 truncate text-right text-ink-deep">
											{#if item.email}
												<a href={`mailto:${item.email}`} class="text-ink-deep no-underline">{item.email}</a>
											{:else}
												-
											{/if}
										</dd>
									</div>
									<div class="flex items-baseline justify-between gap-3">
										<dt class="shrink-0 text-muted">Submitted</dt>
										<dd class="m-0 text-right tabular-nums text-muted">{formatDate(item.createdAt)}</dd>
									</div>
								</dl>
							</li>
						{/each}
					</ul>

					{#if totalPages > 1}
						<div class="mt-5 flex flex-col items-center gap-3 border-t border-line pt-4 text-xs text-muted sm:flex-row sm:justify-between">
							<p class="m-0">
								Showing {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} of {total}
							</p>
							<div class="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
								<button
									type="button"
									onclick={() => void loadRegistrations(page - 1)}
									disabled={page <= 1 || loading}
									class="rounded-full border border-line bg-white px-3.5 py-1.5 font-semibold text-ink transition hover:bg-surface disabled:opacity-45"
								>
									← Previous
								</button>
								<span class="px-1 font-medium whitespace-nowrap text-ink xs:px-2">
									Page {page} of {totalPages}
								</span>
								<button
									type="button"
									onclick={() => void loadRegistrations(page + 1)}
									disabled={page >= totalPages || loading}
									class="rounded-full border border-line bg-white px-3.5 py-1.5 font-semibold text-ink transition hover:bg-surface disabled:opacity-45"
								>
									Next →
								</button>
							</div>
						</div>
					{/if}
				{/if}
			</main>
		</div>
	</div>
{/if}
