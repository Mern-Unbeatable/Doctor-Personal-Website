<script lang="ts">
	import { COUNTRY_CODES, DEFAULT_COUNTRY_CODE, limitPhoneInput, validatePhone, type PhoneCheck } from '../../lib/auth-ui/phone';
	import { checkOtp, emptyOtp, otpFromPaste, OTP_BOX_MAX_LENGTH, OTP_LENGTH, RESEND_COOLDOWN_SECONDS, setOtpDigit, type OtpProblem } from '../../lib/auth-ui/otp';
	import { createMockSession, saveMockSession } from '../../lib/auth-ui/session';
	import { fillTemplate, formatNumber } from '../../lib/auth-ui/format';
	import { checkName } from '../../lib/auth/patient-accounts';
	import { EMPTY_PROFILE, saveProfile } from '../../lib/portal/profile';
	import type { Locale } from '../../lib/i18n/locale';
	import type { LoginText } from '../../lib/i18n/ui';

	interface Props {
		locale: Locale;
		text: LoginText;
		/** The patient's dashboard, already in the page's language. */
		patientHref: string;
		/** The login page, already in the page's language. */
		loginHref: string;
		termsHref: string;
		privacyHref: string;
	}

	let { locale, text, patientHref, loginHref, termsHref, privacyHref }: Props = $props();
	const words = $derived(text.signup);
	/** The agreement sentence in pieces: the words, with {terms} and {privacy} standing where the two links go. */
	const agreeParts = $derived(words.agree.text.split(/(\{terms\}|\{privacy\})/));

	type Step = 'details' | 'otp' | 'exists' | 'success';
	const MS_PER_SECOND = 1000;
	const FIELD =
		'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-3 font-body text-base text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 aria-invalid:border-ink aria-invalid:ring-2 aria-invalid:ring-ink/20';
	const PRIMARY_BUTTON =
		'inline-flex w-full cursor-pointer items-center justify-center rounded-lg border-0 bg-brand px-6 py-3.5 font-body text-base font-medium text-surface no-underline transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';
	const LINK_BUTTON = 'cursor-pointer border-0 bg-transparent p-0 font-body text-base font-medium text-brand underline underline-offset-2';

	let step = $state<Step>('details');
	let fullName = $state('');
	let countryCode = $state(DEFAULT_COUNTRY_CODE);
	let phoneInput = $state('');
	let agreed = $state(false);
	let phone = $state('');
	let nameError = $state<'empty' | 'invalid' | null>(null);
	let phoneError = $state<Extract<PhoneCheck, { ok: false }>['reason'] | null>(null);
	let termsError = $state(false);
	let digits = $state(emptyOtp());
	let otpError = $state<OtpProblem | null>(null);
	let resent = $state(false);
	let serverError = $state('');
	let busy = $state(false);
	let secondsLeft = $state(0);
	let boxes = $state<HTMLInputElement[]>([]);

	// Only the digits the country's numbers have: more cannot be typed or pasted, and a shorter country cuts the number.
	$effect(() => {
		const limited = limitPhoneInput(countryCode, phoneInput);
		if (limited !== phoneInput) phoneInput = limited;
	});

	const nameErrorText = $derived(nameError === 'empty' ? words.errorName : nameError === 'invalid' ? words.errorNameInvalid : '');
	const phoneErrorText = $derived(phoneError === 'empty' ? text.phone.errorEmpty : phoneError === 'invalid' ? text.phone.errorInvalid : '');
	const otpErrorText = $derived(otpError === 'incomplete' ? text.otp.errorIncomplete : otpError === 'wrong' ? text.otp.errorWrong : '');
	const resendLocked = $derived(secondsLeft > 0);

	// One second at a time, until the Resend button unlocks.
	$effect(() => {
		if (step !== 'otp' || secondsLeft <= 0) return;
		const timer = setTimeout(() => (secondsLeft -= 1), MS_PER_SECOND);
		return () => clearTimeout(timer);
	});

	const post = (url: string, body: unknown) =>
		fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'dashboard' }, body: JSON.stringify(body) });

	function showCodeStep() {
		digits = emptyOtp();
		otpError = null;
		serverError = '';
		resent = false;
		secondsLeft = RESEND_COOLDOWN_SECONDS;
		step = 'otp';
	}

	/** Name, number and the agreement are checked here; then the server says whether the number is already registered. */
	async function submitDetails(event: SubmitEvent) {
		event.preventDefault();
		serverError = '';
		const name = checkName(fullName);
		nameError = name.ok ? null : name.reason === 'invalid' ? 'invalid' : 'empty';
		// A name of one letter is as good as none.
		if (!name.ok && name.reason === 'short') nameError = 'empty';
		const check = validatePhone(countryCode, phoneInput);
		phoneError = check.ok ? null : check.reason;
		termsError = !agreed;
		if (!name.ok || !check.ok || !agreed || busy) return;
		phone = check.e164;
		busy = true;
		try {
			const response = await post('/api/auth/phone-check', { phone });
			if (response.ok) {
				const body = (await response.json()) as { exists?: boolean };
				if (body.exists) step = 'exists';
				else showCodeStep();
			} else {
				serverError = response.status === 429 ? words.errorTooMany : words.errorFailed;
			}
		} catch {
			serverError = words.errorFailed;
		}
		busy = false;
	}

	function focusBox(index: number) {
		boxes[index]?.focus();
	}

	function onDigitInput(index: number, event: Event) {
		const value = (event.currentTarget as HTMLInputElement).value;
		digits = setOtpDigit(digits, index, value);
		(event.currentTarget as HTMLInputElement).value = digits[index] ?? '';
		if (digits[index] && index < OTP_LENGTH - 1) focusBox(index + 1);
	}

	function onDigitKeydown(index: number, event: KeyboardEvent) {
		if (event.key === 'Backspace' && digits[index] === '' && index > 0) focusBox(index - 1);
	}

	function onPaste(event: ClipboardEvent) {
		event.preventDefault();
		digits = otpFromPaste(event.clipboardData?.getData('text') ?? '');
		focusBox(Math.min(digits.filter(Boolean).length, OTP_LENGTH - 1));
	}

	function resend() {
		if (resendLocked) return;
		digits = emptyOtp();
		otpError = null;
		resent = true;
		secondsLeft = RESEND_COOLDOWN_SECONDS;
		focusBox(0);
	}

	/** The server's answer in the visitor's language: only the reason and the status are used. */
	function refusalText(status: number, reason: string | undefined): string {
		if (status === 429) return words.errorTooMany;
		if (reason === 'exists') return words.errorExists;
		if (reason === 'code') return text.otp.errorWrong;
		return words.errorFailed;
	}

	async function verify(event: SubmitEvent) {
		event.preventDefault();
		otpError = checkOtp(digits);
		serverError = '';
		if (otpError || busy) return;
		busy = true;
		try {
			const response = await post('/api/auth/phone-signup', { phone, name: fullName, code: digits.join('') });
			if (response.ok) {
				const body = (await response.json()) as { phone?: string };
				const saved = typeof body.phone === 'string' && body.phone !== '' ? body.phone : phone;
				// The new patient is signed in at once, and the dashboard greets them by name.
				saveMockSession(sessionStorage, createMockSession('patient', saved, Date.now()));
				const named = checkName(fullName);
				saveProfile(localStorage, saved, { ...EMPTY_PROFILE, fullName: named.ok ? named.name : fullName.trim() });
				step = 'success';
				window.location.assign(patientHref);
			} else {
				const body = (await response.json().catch(() => ({}))) as { reason?: string };
				if (body.reason === 'exists') step = 'exists';
				else serverError = refusalText(response.status, body.reason);
			}
		} catch {
			serverError = words.errorFailed;
		}
		busy = false;
	}
</script>

{#if step === 'details'}
	<form onsubmit={submitDetails} novalidate class="flex flex-col gap-5" data-step="details" data-signup-form>
		<div class="flex flex-col gap-2">
			<label for="signup-name" class="font-body text-sm font-medium text-ink">{words.nameLabel}</label>
			<input
				id="signup-name"
				data-signup-name
				type="text"
				autocomplete="name"
				maxlength="80"
				placeholder={words.namePlaceholder}
				bind:value={fullName}
				aria-invalid={nameError ? 'true' : undefined}
				aria-describedby={nameError ? 'signup-name-error' : undefined}
				class={FIELD}
			/>
			{#if nameError}
				<p id="signup-name-error" data-signup-name-error role="alert" class="m-0 text-sm font-medium text-ink">{nameErrorText}</p>
			{/if}
		</div>

		<div class="flex flex-col gap-2">
			<label for="signup-country" class="font-body text-sm font-medium text-ink">{text.phone.country}</label>
			<select id="signup-country" data-country-select bind:value={countryCode} class={FIELD}>
				{#each COUNTRY_CODES as country (country.iso)}
					<option value={country.dial}>{text.phone.countries[country.iso] ?? country.name} ({country.dial})</option>
				{/each}
			</select>
		</div>

		<div class="flex flex-col gap-2">
			<label for="signup-phone" class="font-body text-sm font-medium text-ink">{text.phone.number}</label>
			<div class="flex items-stretch gap-2">
				<span class="inline-flex shrink-0 items-center rounded-[0.625rem] border border-card-border/60 bg-mist/50 px-3.5 font-body text-base text-ink" aria-hidden="true">{countryCode}</span>
				<input
					id="signup-phone"
					data-phone-input
					type="tel"
					inputmode="numeric"
					autocomplete="tel-national"
					placeholder={text.phone.placeholder}
					bind:value={phoneInput}
					aria-invalid={phoneError ? 'true' : undefined}
					aria-describedby={phoneError ? 'signup-phone-error' : undefined}
					class={`${FIELD} min-w-0`}
				/>
			</div>
			{#if phoneError}
				<p id="signup-phone-error" data-phone-error role="alert" class="m-0 text-sm font-medium text-ink">{phoneErrorText}</p>
			{/if}
		</div>

		<div class="flex flex-col gap-2">
			<label class="flex cursor-pointer items-start gap-3 font-body text-sm text-ink">
				<input type="checkbox" data-signup-terms bind:checked={agreed} aria-invalid={termsError && !agreed ? 'true' : undefined} class="mt-0.5 size-4 shrink-0 cursor-pointer accent-brand" />
				<span>
					{#each agreeParts as part, index (index)}{#if part === '{terms}'}<a href={termsHref} target="_blank" rel="noopener" class="font-medium text-brand underline underline-offset-2">{words.agree.terms}</a>{:else if part === '{privacy}'}<a href={privacyHref} target="_blank" rel="noopener" class="font-medium text-brand underline underline-offset-2">{words.agree.privacy}</a>{:else}{part}{/if}{/each}
				</span>
			</label>
			{#if termsError && !agreed}
				<p data-signup-terms-error role="alert" class="m-0 text-sm font-medium text-ink">{words.errorTerms}</p>
			{/if}
		</div>

		{#if serverError}
			<p data-signup-error role="alert" class="m-0 text-sm font-medium text-ink">{serverError}</p>
		{/if}

		<button type="submit" data-signup-submit disabled={busy} class={PRIMARY_BUTTON}>{words.submit}</button>
		<p class="m-0 text-center text-sm text-muted">
			{words.haveAccount}
			<a href={loginHref} data-signup-login-link class="ml-1 font-medium text-brand no-underline hover:underline">{words.loginLink}</a>
		</p>
	</form>
{:else if step === 'otp'}
	<form onsubmit={verify} novalidate class="flex flex-col gap-5" data-step="otp">
		<div class="flex flex-col gap-1">
			<h2 class="m-0 font-display text-xl font-semibold text-ink">{text.otp.heading}</h2>
			<p class="m-0 font-body text-base text-ink">
				<span data-otp-number>{fillTemplate(text.otp.sent, { phone })}</span>
				<button type="button" data-otp-edit-number onclick={() => (step = 'details')} class={`ml-1 ${LINK_BUTTON}`}>{text.otp.changeNumber}</button>
			</p>
		</div>

		<div class="flex justify-between gap-2" role="group" aria-label={text.otp.heading}>
			{#each digits as digit, index (index)}
				<input
					bind:this={boxes[index]}
					data-otp-input
					type="text"
					inputmode="numeric"
					autocomplete={index === 0 ? 'one-time-code' : 'off'}
					maxlength={OTP_BOX_MAX_LENGTH}
					value={digit}
					aria-label={fillTemplate(text.otp.digit, { n: formatNumber(index + 1, locale) })}
					aria-invalid={otpError ? 'true' : undefined}
					oninput={(event) => onDigitInput(index, event)}
					onkeydown={(event) => onDigitKeydown(index, event)}
					onpaste={onPaste}
					class={`${FIELD} px-0! text-center text-xl font-medium min-w-0 flex-1`}
				/>
			{/each}
		</div>

		{#if otpError}
			<p data-otp-error role="alert" class="m-0 text-sm font-medium text-ink">{otpErrorText}</p>
		{/if}
		{#if serverError}
			<p data-otp-server-error role="alert" class="m-0 text-sm font-medium text-ink">{serverError}</p>
		{/if}
		{#if resent && !otpError}
			<p data-otp-resent role="status" class="m-0 text-sm text-muted">{text.otp.resent}</p>
		{/if}

		<button type="submit" data-otp-verify disabled={busy} class={PRIMARY_BUTTON}>{words.verify}</button>

		<div class="flex flex-col items-start gap-1">
			<button type="button" data-otp-resend disabled={resendLocked} onclick={resend} class={`${LINK_BUTTON} disabled:cursor-not-allowed disabled:text-muted disabled:no-underline`}>
				{resendLocked ? fillTemplate(text.otp.resendIn, { s: formatNumber(secondsLeft, locale) }) : text.otp.resend}
			</button>
			<p class="m-0 text-xs text-muted">{text.otp.demoNote}</p>
		</div>
	</form>
{:else if step === 'exists'}
	<div data-signup-exists role="status" class="flex flex-col gap-4" data-step="exists">
		<h2 class="m-0 font-display text-xl font-semibold text-ink">{words.exists.title}</h2>
		<p class="m-0 font-body text-base text-ink">{fillTemplate(words.exists.body, { phone })}</p>
		<a href={loginHref} data-signup-go-login class={PRIMARY_BUTTON}>{words.exists.login}</a>
		<button type="button" data-signup-another onclick={() => (step = 'details')} class={`self-start ${LINK_BUTTON}`}>{words.exists.another}</button>
	</div>
{:else}
	<div data-signup-success role="status" class="flex flex-col gap-4" data-step="success">
		<h2 class="m-0 font-display text-xl font-semibold text-ink">{words.success.title}</h2>
		<p class="m-0 font-body text-base text-ink">{fillTemplate(words.success.body, { name: fullName.trim() })}</p>
		<!-- The page is already on its way; this link is only for a browser that did not follow it. -->
		<a href={patientHref} data-signup-continue data-astro-reload class={PRIMARY_BUTTON}>{words.success.continue}</a>
	</div>
{/if}
