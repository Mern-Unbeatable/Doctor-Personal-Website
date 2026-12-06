<script lang="ts">
	import { COUNTRY_CODES, DEFAULT_COUNTRY_CODE, limitPhoneInput, validatePhone, type PhoneCheck } from '../../lib/auth-ui/phone';
	import { checkOtp, emptyOtp, isOtpComplete, otpFromPaste, OTP_BOX_MAX_LENGTH, OTP_LENGTH, RESEND_COOLDOWN_SECONDS, setOtpDigit, type OtpProblem } from '../../lib/auth-ui/otp';
	import { createMockSession, saveMockSession } from '../../lib/auth-ui/session';
	import { fillTemplate, formatNumber } from '../../lib/auth-ui/format';
	import type { Locale } from '../../lib/i18n/locale';
	import type { LoginText } from '../../lib/i18n/ui';
	import { createMutation } from '@tanstack/svelte-query';
	import { isApiError } from '../../lib/api/client';
	import { getQueryClient } from '../../lib/api/query-client';
	import { login as backendLogin, phoneLogin, startLocalSession } from '../../lib/api/api';
	import { setBackendUrl } from '../../lib/api/backend';
	import { authStore } from '../../lib/state/auth';
	import { EMPTY_PROFILE, loadProfile, saveProfile } from '../../lib/portal/profile';

	interface Props {
		locale: Locale;
		text: LoginText;
		/** The doctor's and the compounder's dashboard. */
		dashboardHref: string;
		/** The patient's dashboard, already in the page's language. */
		patientHref: string;
		/** The patient sign-up page, already in the page's language. */
		signupHref: string;
		/** The separate backend that checks the number and the code (set on the server). Empty: this website checks them itself. */
		backendUrl?: string;
	}

	let { locale, text, dashboardHref, patientHref, signupHref, backendUrl = '' }: Props = $props();
	const useBackend = backendUrl !== '';
	if (useBackend) setBackendUrl(backendUrl);

	type Step = 'phone' | 'otp' | 'success';
	const MS_PER_SECOND = 1000;
	const FIELD =
		'w-full rounded-[0.625rem] border border-card-border/60 bg-surface px-3.5 py-3 font-body text-base text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 aria-invalid:border-ink aria-invalid:ring-2 aria-invalid:ring-ink/20';
	const PRIMARY_BUTTON =
		'inline-flex w-full cursor-pointer items-center justify-center rounded-lg border-0 bg-brand px-6 py-3.5 font-body text-base font-medium text-surface no-underline transition hover:bg-feature disabled:cursor-not-allowed disabled:opacity-60';

	let step = $state<Step>('phone');
	let countryCode = $state(DEFAULT_COUNTRY_CODE);
	let phoneInput = $state('');
	let phone = $state('');
	let phoneError = $state<Extract<PhoneCheck, { ok: false }>['reason'] | null>(null);
	let digits = $state(emptyOtp());
	let otpError = $state<OtpProblem | null>(null);
	let resent = $state(false);
	/** What the server said when it refused the sign-in (an unknown number, a switched-off account). */
	let serverError = $state('');
	/** The number is not registered: the message then points to the sign-up page. */
	let notRegistered = $state(false);
	let signingIn = $state(false);
	const login = createMutation(() => ({ mutationFn: (code: string) => phoneLogin(phone, code) }), () => getQueryClient());
	/** With a backend: the browser signs in to it directly, then this website opens the dashboard session from the token. */
	const backendSignIn = createMutation(
		() => ({
			mutationFn: async (code: string): Promise<{ role?: string; phone?: string; name?: string }> => {
				const session = await backendLogin(phone, code);
				if (session.user.role === 'PATIENT') return { role: 'patient', phone: session.user.phone, name: session.user.name };
				try {
					return await startLocalSession(session.token);
				} catch (error) {
					// Not let in here (a switched-off compounder, say): nobody stays signed in half way.
					authStore.getState().signOut();
					throw error;
				}
			},
		}),
		() => getQueryClient(),
	);
	/** Where the person goes next. The server says who they are, from their number. */
	let landing = $state(dashboardHref);
	let secondsLeft = $state(0);
	let boxes = $state<HTMLInputElement[]>([]);

	// Only the digits the country's numbers have: more cannot be typed or pasted, and a shorter country cuts the number.
	$effect(() => {
		const limited = limitPhoneInput(countryCode, phoneInput);
		if (limited !== phoneInput) phoneInput = limited;
	});

	const phoneErrorText = $derived(phoneError === 'empty' ? text.phone.errorEmpty : phoneError === 'invalid' ? text.phone.errorInvalid : '');
	const otpErrorText = $derived(otpError === 'incomplete' ? text.otp.errorIncomplete : otpError === 'wrong' ? text.otp.errorWrong : '');
	const resendLocked = $derived(secondsLeft > 0);

	// One second at a time, until the Resend button unlocks.
	$effect(() => {
		if (step !== 'otp' || secondsLeft <= 0) return;
		const timer = setTimeout(() => (secondsLeft -= 1), MS_PER_SECOND);
		return () => clearTimeout(timer);
	});

	function submitPhone(event: SubmitEvent) {
		event.preventDefault();
		const check = validatePhone(countryCode, phoneInput);
		phoneError = check.ok ? null : check.reason;
		if (!check.ok) return;
		phone = check.e164;
		showCodeStep();
	}

	function showCodeStep() {
		digits = emptyOtp();
		otpError = null;
		resent = false;
		secondsLeft = RESEND_COOLDOWN_SECONDS;
		step = 'otp';
	}

	function editNumber() {
		step = 'phone';
	}

	function focusBox(index: number) {
		boxes[index]?.focus();
	}

	function onDigitInput(index: number, event: Event) {
		const value = (event.currentTarget as HTMLInputElement).value;
		digits = setOtpDigit(digits, index, value);
		// the box shows only its own digit, even if the typed character was refused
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

	/** The server's answer in the visitor's language: its own wording is English, so only the reason and the status are used. */
	function refusalText(status: number, reason: string | undefined): string {
		notRegistered = reason === 'unregistered';
		if (reason === 'unregistered') return text.otp.errorUnregistered;
		if (reason === 'inactive') return text.otp.errorInactive;
		if (status === 429) return text.otp.errorTooMany;
		if (status === 503) return text.otp.errorNotSetUp;
		return text.otp.errorWrong;
	}

	/** The doctor and the compounder: the server checks the number and the code and starts a real session. */
	async function startRealSession(): Promise<{ ok: true; patient: boolean } | { ok: false }> {
		try {
			const body = useBackend ? await backendSignIn.mutateAsync(digits.join('')) : await login.mutateAsync(digits.join(''));
			// A demonstration number signs in as the real account, so the server says which number that is.
			if (typeof body.phone === 'string' && body.phone !== '') phone = body.phone;
			// A patient is greeted by the name the backend knows, until they write their own in the profile.
			const name = (body as { name?: string }).name;
			if (body.role === 'patient' && name && loadProfile(localStorage, phone).fullName === '') saveProfile(localStorage, phone, { ...EMPTY_PROFILE, fullName: name });
			return { ok: true, patient: body.role === 'patient' };
		} catch (error) {
			serverError = isApiError(error) && !error.isNetworkError ? refusalText(error.status, error.reason) : text.otp.errorWrong;
			return { ok: false };
		}
	}

	async function signIn() {
		const session = await startRealSession();
		if (!session.ok) return;
		if (session.patient) saveMockSession(sessionStorage, createMockSession('patient', phone, Date.now()));
		landing = session.patient ? patientHref : dashboardHref;
		step = 'success';
		// Straight into the dashboard. A full page load, so it starts fresh and reads the session that was just saved.
		window.location.assign(landing);
	}

	async function verify(event: SubmitEvent) {
		event.preventDefault();
		// With a backend the backend judges the code (its codes are not the demonstration code): only the length is checked here.
		otpError = useBackend ? (isOtpComplete(digits) ? null : 'incomplete') : checkOtp(digits);
		serverError = '';
		notRegistered = false;
		if (otpError || signingIn) return;
		signingIn = true;
		await signIn();
		signingIn = false;
	}
</script>

{#if step === 'phone'}
	<form onsubmit={submitPhone} novalidate class="flex flex-col gap-5" data-step="phone">
		<div class="flex flex-col gap-2">
			<label for="login-country" class="font-body text-sm font-medium text-ink">{text.phone.country}</label>
			<select id="login-country" data-country-select bind:value={countryCode} class={FIELD}>
				{#each COUNTRY_CODES as country (country.iso)}
					<option value={country.dial}>{text.phone.countries[country.iso] ?? country.name} ({country.dial})</option>
				{/each}
			</select>
		</div>

		<div class="flex flex-col gap-2">
			<label for="login-phone" class="font-body text-sm font-medium text-ink">{text.phone.number}</label>
			<div class="flex items-stretch gap-2">
				<span class="inline-flex shrink-0 items-center rounded-[0.625rem] border border-card-border/60 bg-mist/50 px-3.5 font-body text-base text-ink" aria-hidden="true">{countryCode}</span>
				<input
					id="login-phone"
					data-phone-input
					type="tel"
					inputmode="numeric"
					autocomplete="tel-national"
					placeholder={text.phone.placeholder}
					bind:value={phoneInput}
					aria-invalid={phoneError ? 'true' : undefined}
					aria-describedby={phoneError ? 'login-phone-error' : undefined}
					class={`${FIELD} min-w-0`}
				/>
			</div>
			{#if phoneError}
				<p id="login-phone-error" data-phone-error role="alert" class="m-0 text-sm font-medium text-ink">{phoneErrorText}</p>
			{/if}
		</div>

		<button type="submit" data-phone-submit class={PRIMARY_BUTTON}>{text.phone.submit}</button>
	</form>
{:else if step === 'otp'}
	<form onsubmit={verify} novalidate class="flex flex-col gap-5" data-step="otp">
		<div class="flex flex-col gap-1">
			<h2 class="m-0 font-display text-xl font-semibold text-ink">{text.otp.heading}</h2>
			<p class="m-0 font-body text-base text-ink">
				<span data-otp-number>{fillTemplate(text.otp.sent, { phone })}</span>
				<button type="button" data-otp-edit-number onclick={editNumber} class="ml-1 cursor-pointer border-0 bg-transparent p-0 font-body text-base font-medium text-brand underline underline-offset-2">{text.otp.changeNumber}</button>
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
			<p data-otp-server-error role="alert" class="m-0 text-sm font-medium text-ink">
				{serverError}
				{#if notRegistered}
					<a href={signupHref} data-login-signup-link class="ml-1 font-medium text-brand underline underline-offset-2">{text.signup.newHere} {text.signup.createLink}</a>
				{/if}
			</p>
		{/if}
		{#if resent && !otpError}
			<p data-otp-resent role="status" class="m-0 text-sm text-muted">{text.otp.resent}</p>
		{/if}

		<button type="submit" data-otp-verify class={PRIMARY_BUTTON}>{text.otp.verify}</button>

		<div class="flex flex-col items-start gap-1">
			<button type="button" data-otp-resend disabled={resendLocked} onclick={resend} class="cursor-pointer border-0 bg-transparent p-0 font-body text-base font-medium text-brand underline underline-offset-2 disabled:cursor-not-allowed disabled:text-muted disabled:no-underline">
				{resendLocked ? fillTemplate(text.otp.resendIn, { s: formatNumber(secondsLeft, locale) }) : text.otp.resend}
			</button>
			<!-- The demonstration code only applies to this website's own sign-in, not to a backend. -->
			{#if !useBackend}<p class="m-0 text-xs text-muted">{text.otp.demoNote}</p>{/if}
		</div>
	</form>
{:else}
	<div data-login-success role="status" class="flex flex-col gap-4" data-step="success">
		<h2 class="m-0 font-display text-xl font-semibold text-ink">{text.success.title}</h2>
		<p class="m-0 font-body text-base text-ink">{text.success.body}</p>
		<!-- The page is already on its way; this link is only for a browser that did not follow it. -->
		<a href={landing} data-login-continue data-astro-reload class={PRIMARY_BUTTON}>{text.success.continue}</a>
	</div>
{/if}
