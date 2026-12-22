<script lang="ts">
	let name = $state('');
	let phone = $state('');
	let email = $state('');
	let submitting = $state(false);
	let errorMessage = $state('');
	let successMessage = $state('');

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		errorMessage = '';
		successMessage = '';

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

			successMessage =
				payload.message || 'Your 7-day free demo request has been received. Our team will contact you shortly.';
			name = '';
			phone = '';
			email = '';
		} catch {
			errorMessage = 'Network error. Please check your connection and try again.';
		} finally {
			submitting = false;
		}
	}
</script>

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
				required
				autocomplete="tel"
				placeholder="e.g. +880 17XX-XXXXXX"
				bind:value={phone}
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

	{#if successMessage}
		<p role="status" class="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
			{successMessage}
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
