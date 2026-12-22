<script lang="ts">
	let name = $state('');
	let phone = $state('');
	let email = $state('');
	let submitting = $state(false);
	let errorMessage = $state('');
	let submitted = $state<{ name: string; phone: string; message: string } | null>(null);

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		errorMessage = '';

		const trimmedName = name.trim();
		const trimmedPhone = phone.trim();
		const trimmedEmail = email.trim();

		if (!trimmedName) {
			errorMessage = 'Please enter your name.';
			return;
		}
		if (!trimmedPhone || trimmedPhone.replace(/\D/g, '').length < 8) {
			errorMessage = 'Please enter a valid phone number.';
			return;
		}

		submitting = true;
		try {
			const response = await fetch('/api/demo-registration', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name: trimmedName,
					phone: trimmedPhone,
					email: trimmedEmail || undefined,
				}),
			});

			const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };

			if (!response.ok) {
				errorMessage = payload.error || 'Something went wrong. Please try again.';
				return;
			}

			submitted = {
				name: trimmedName,
				phone: trimmedPhone,
				message:
					payload.message || 'Your 7-day free demo request has been received. Our team will contact you shortly.',
			};
			name = '';
			phone = '';
			email = '';
		} catch {
			errorMessage = 'Network error. Please check your connection and try again.';
		} finally {
			submitting = false;
		}
	}

	function resetForm() {
		submitted = null;
		errorMessage = '';
	}
</script>

{#if submitted}
	<div
		role="status"
		aria-live="polite"
		class="confirm-card flex flex-col items-center rounded-3xl border border-emerald-200/80 bg-white/95 p-7 text-center shadow-sm backdrop-blur-sm sm:p-10"
	>
		<div class="confirm-badge relative grid size-16 place-items-center rounded-full bg-emerald-100 text-emerald-700 ring-8 ring-emerald-50">
			<span aria-hidden="true" class="confirm-pulse absolute inset-0 rounded-full bg-emerald-400/25"></span>
			<svg aria-hidden="true" viewBox="0 0 24 24" class="relative size-8 fill-none stroke-current" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
				<polyline class="confirm-check" points="20 6 9 17 4 12" />
			</svg>
		</div>

		<span class="mt-5 inline-flex items-center rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold tracking-wide text-emerald-700 uppercase">
			Request Confirmed
		</span>

		<h3 class="mt-3 font-display text-2xl font-semibold tracking-tight text-ink">
			Thank you, {submitted.name}!
		</h3>

		<p class="mt-2 max-w-md text-sm leading-relaxed text-muted">
			Your 7-day free demo request has been submitted successfully. Our onboarding team will contact you at
			<strong class="font-semibold text-ink">{submitted.phone}</strong> shortly to set up your personal website and digital clinic.
		</p>

		<div class="mt-6 w-full rounded-2xl border border-line bg-surface/50 px-4 py-3 text-xs text-ink-deep">
			Need immediate assistance? Use the WhatsApp button to chat with our team directly.
		</div>

		<button
			type="button"
			onclick={resetForm}
			class="mt-6 inline-flex items-center justify-center rounded-full border border-brand/30 bg-white px-6 py-2.5 text-sm font-semibold text-brand transition hover:bg-brand hover:text-surface"
		>
			Submit Another Request
		</button>
	</div>
{:else}
	<form
		onsubmit={handleSubmit}
		class="rounded-3xl border border-card-border/40 bg-white/85 p-6 shadow-sm backdrop-blur-sm sm:p-8"
		novalidate
	>
		<div class="mb-6">
			<span class="inline-flex items-center rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold tracking-wide text-brand uppercase">
				7-Day Free Demo
			</span>
			<h3 class="mt-3 text-2xl font-semibold tracking-tight text-ink">Register for Your Free Demo</h3>
			<p class="mt-1.5 text-sm text-muted">
				Fill in your details below and our team will set up your personal 7-day trial.
			</p>
		</div>

		<div class="space-y-4">
			<div>
				<label for="doc-name" class="mb-1.5 block text-sm font-medium text-ink">
					Doctor's Name <span class="text-red-600">*</span>
				</label>
				<input
					id="doc-name"
					name="name"
					type="text"
					required
					autocomplete="name"
					placeholder="e.g. Dr. Mahmudul Hasan"
					bind:value={name}
					class="w-full rounded-xl border border-card-border/50 bg-surface/40 px-4 py-3 text-sm text-ink placeholder:text-muted/70 outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15"
				/>
			</div>

			<div>
				<label for="doc-phone" class="mb-1.5 block text-sm font-medium text-ink">
					Phone Number <span class="text-red-600">*</span>
				</label>
				<input
					id="doc-phone"
					name="phone"
					type="tel"
					inputmode="numeric"
					maxlength="11"
					required
					autocomplete="tel"
					placeholder="017XXXXXXXX"
					value={phone}
					oninput={(e) => {
						const cleaned = e.currentTarget.value.replace(/\D/g, '').slice(0, 11);
						phone = cleaned;
						e.currentTarget.value = cleaned;
					}}
					class="w-full rounded-xl border border-card-border/50 bg-surface/40 px-4 py-3 text-sm text-ink placeholder:text-muted/70 outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15"
				/>
			</div>

			<div>
				<label for="doc-email" class="mb-1.5 block text-sm font-medium text-ink">
					Email Address <span class="text-xs font-normal text-muted">(Optional)</span>
				</label>
				<input
					id="doc-email"
					name="email"
					type="email"
					autocomplete="email"
					placeholder="e.g. doctor@clinic.com"
					bind:value={email}
					class="w-full rounded-xl border border-card-border/50 bg-surface/40 px-4 py-3 text-sm text-ink placeholder:text-muted/70 outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15"
				/>
			</div>
		</div>

		{#if errorMessage}
			<p role="alert" class="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
				{errorMessage}
			</p>
		{/if}

		<button
			type="submit"
			disabled={submitting}
			class="mt-6 inline-flex w-full items-center justify-center rounded-full bg-brand px-6 py-3.5 text-sm font-semibold text-surface transition hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
		>
			{submitting ? 'Submitting...' : 'Book 7-Day Free Demo'}
		</button>

		<p class="mt-3 text-center text-xs text-muted">
			No credit card required. Full access for 7 days.
		</p>
	</form>
{/if}

<style>
	.confirm-card {
		animation: confirm-enter 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}
	.confirm-badge {
		animation: badge-pop 520ms cubic-bezier(0.34, 1.56, 0.64, 1) 80ms both;
	}
	.confirm-pulse {
		animation: badge-pulse 1.4s ease-out 220ms 2 both;
	}
	.confirm-check {
		stroke-dasharray: 28;
		stroke-dashoffset: 28;
		animation: check-draw 420ms ease-out 240ms forwards;
	}

	@keyframes confirm-enter {
		from {
			opacity: 0;
			transform: translateY(14px) scale(0.96);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	@keyframes badge-pop {
		from {
			opacity: 0;
			transform: scale(0.5);
		}
		to {
			opacity: 1;
			transform: scale(1);
		}
	}

	@keyframes badge-pulse {
		0% {
			opacity: 0.65;
			transform: scale(1);
		}
		100% {
			opacity: 0;
			transform: scale(1.65);
		}
	}

	@keyframes check-draw {
		to {
			stroke-dashoffset: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.confirm-card,
		.confirm-badge,
		.confirm-pulse,
		.confirm-check {
			animation: none;
			stroke-dashoffset: 0;
		}
	}
</style>
