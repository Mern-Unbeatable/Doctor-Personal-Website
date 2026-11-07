<script lang="ts">
	import { Calendar, ChevronDown } from '@lucide/svelte';
	import ArrowUpRight from '../ui/ArrowUpRight.svelte';
	import {
		CONTACT_FORM,
		CONTACT_HEADING,
		CONTACT_SERVICE_OPTIONS,
		CONTACT_SUBTITLE,
	} from '../../lib/contact/content';
	import {
		BOOK_APPOINTMENT_IMAGE,
		BOOK_APPOINTMENT_LAYOUT,
	} from '../../lib/book-appointment/content';

	let dateFocused = $state(false);

	const fieldClass =
		'w-full rounded-xl border border-white/55 bg-ink/10 px-4 py-3.5 font-body text-[0.9375rem] font-normal text-white outline-none placeholder:text-white/70 transition focus:border-white focus:bg-ink/15 min-[375px]:rounded-[0.9rem] min-[375px]:px-5 min-[375px]:py-4';
</script>

<div
	class="grid grid-cols-1 gap-5 min-[768px]:gap-6 min-[1020px]:grid-cols-2 min-[1020px]:items-stretch min-[1020px]:gap-7"
>
	<figure
		class="m-0 min-h-0 overflow-hidden rounded-[1.5rem] min-[375px]:rounded-[1.75rem] min-[1020px]:rounded-[2rem]"
	>
		<img
			src={BOOK_APPOINTMENT_IMAGE.src}
			alt={BOOK_APPOINTMENT_IMAGE.alt}
			width={BOOK_APPOINTMENT_IMAGE.width}
			height={BOOK_APPOINTMENT_IMAGE.height}
			class="h-full min-h-[16rem] w-full object-cover object-center min-[768px]:min-h-[20rem] min-[1020px]:min-h-0 min-[1020px]:aspect-[6/5]"
			loading="lazy"
			decoding="async"
		/>
	</figure>

	<div
		class="flex h-full flex-col rounded-[1.5rem] bg-feature px-7 py-8 text-white min-[375px]:rounded-[1.75rem] min-[375px]:px-10 min-[375px]:py-11 min-[768px]:px-12 min-[768px]:py-12 min-[1020px]:rounded-[2rem] min-[1020px]:px-14 min-[1020px]:py-13"
	>
		<header class="mb-5 shrink-0 min-[375px]:mb-6">
			<h2
				id={BOOK_APPOINTMENT_LAYOUT.formId}
				class="m-0 font-display text-[clamp(1.85rem,3.5vw,2.5rem)] font-bold leading-none tracking-[-0.03em]"
			>
				{CONTACT_HEADING}
			</h2>
			<p
				class="mt-3 mb-0 font-body text-[0.9375rem] font-normal leading-relaxed text-white/85 min-[375px]:text-[1rem]"
			>
				{CONTACT_SUBTITLE}.
			</p>
		</header>

		<form
			class="flex min-h-0 flex-1 flex-col gap-3.5 min-[375px]:gap-4"
			action={`#${BOOK_APPOINTMENT_LAYOUT.sectionId}`}
			method="get"
		>
			<label class="sr-only" for="book-name">{CONTACT_FORM.namePlaceholder}</label>
			<input
				id="book-name"
				name="name"
				type="text"
				autocomplete="name"
				placeholder={CONTACT_FORM.namePlaceholder}
				class={fieldClass}
			/>

			<label class="sr-only" for="book-email">{CONTACT_FORM.emailPlaceholder}</label>
			<input
				id="book-email"
				name="email"
				type="email"
				autocomplete="email"
				placeholder={CONTACT_FORM.emailPlaceholder}
				class={fieldClass}
			/>

			<div class="relative shrink-0">
				<label class="sr-only" for="book-date">{CONTACT_FORM.datePlaceholder}</label>
				<input
					id="book-date"
					name="date"
					type={dateFocused ? 'date' : 'text'}
					placeholder={CONTACT_FORM.datePlaceholder}
					onfocus={() => (dateFocused = true)}
					onblur={(e) => {
						if (!e.currentTarget.value) dateFocused = false;
					}}
					class="{fieldClass} appearance-none pr-12 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0"
				/>
				<span
					class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/80"
					aria-hidden="true"
				>
					<Calendar class="size-5" strokeWidth={1.75} />
				</span>
			</div>

			<div class="relative shrink-0">
				<label class="sr-only" for="book-service">{CONTACT_FORM.servicePlaceholder}</label>
				<select id="book-service" name="service" class="{fieldClass} appearance-none pr-12">
					<option value="" disabled selected class="bg-feature text-ink">
						{CONTACT_FORM.servicePlaceholder}
					</option>
					{#each CONTACT_SERVICE_OPTIONS as option}
						<option value={option} class="bg-feature text-ink">{option}</option>
					{/each}
				</select>
				<span
					class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/80"
					aria-hidden="true"
				>
					<ChevronDown class="size-5" strokeWidth={1.75} />
				</span>
			</div>

			<label class="sr-only" for="book-message">{CONTACT_FORM.messagePlaceholder}</label>
			<textarea
				id="book-message"
				name="message"
				rows="4"
				placeholder={CONTACT_FORM.messagePlaceholder}
				class="{fieldClass} min-h-[7.5rem] flex-1 resize-none"
			></textarea>

			<button
				type="submit"
				class="mt-1 inline-flex w-full shrink-0 items-center justify-center gap-3 rounded-xl bg-brand px-5 py-3.5 font-body text-[1.0625rem] font-medium text-white transition hover:bg-ink-deep min-[375px]:gap-3.5 min-[375px]:rounded-[0.9rem] min-[375px]:py-4 min-[375px]:text-[1.125rem]"
			>
				{CONTACT_FORM.submitLabel}
				<ArrowUpRight class="size-6 min-[375px]:size-7" />
			</button>
		</form>
	</div>
</div>
