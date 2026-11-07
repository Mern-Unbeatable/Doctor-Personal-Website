<script lang="ts">
	import { Calendar, ChevronDown } from '@lucide/svelte';
	import ArrowUpRight from '../ui/ArrowUpRight.svelte';
	import SocialIcon from '../ui/SocialIcon.svelte';
	import {
		CONTACT_FORM,
		CONTACT_HEADING,
		CONTACT_HOURS,
		CONTACT_IMAGE,
		CONTACT_LAYOUT,
		CONTACT_LOCATION,
		CONTACT_SERVICE_OPTIONS,
		CONTACT_SOCIALS,
		CONTACT_SUBTITLE,
		CONTACT_SUPPORT,
	} from '../../lib/contact/content';
	import { SITE_CONTAINER } from '../../lib/ui/classes';

	let dateFocused = $state(false);

	const fieldClass =
		'w-full rounded-xl border border-white/55 bg-ink/10 px-4 py-3.5 font-body text-[0.9375rem] font-normal text-white outline-none placeholder:text-white/70 transition focus:border-white focus:bg-ink/15 min-[375px]:rounded-[0.9rem] min-[375px]:px-5 min-[375px]:py-4';
</script>

<section
	id={CONTACT_LAYOUT.sectionId}
	aria-labelledby={CONTACT_LAYOUT.headingId}
	class="w-full bg-surface py-[clamp(3rem,7vw,5rem)]"
>
	<div class={SITE_CONTAINER}>
		<div
			class="grid grid-cols-1 gap-5 min-[768px]:gap-6 min-[1020px]:grid-cols-2 min-[1020px]:items-stretch min-[1020px]:gap-7"
		>
			<!-- Left: photo + clinic details -->
			<div class="flex min-h-0 flex-col gap-5 min-[768px]:gap-6">
				<figure class="m-0 min-h-0 flex-1 overflow-hidden rounded-[1.5rem] min-[375px]:rounded-[1.75rem] min-[1020px]:rounded-[2rem]">
					<img
						src={CONTACT_IMAGE.src}
						alt={CONTACT_IMAGE.alt}
						width={CONTACT_IMAGE.width}
						height={CONTACT_IMAGE.height}
						class="h-full min-h-[14rem] w-full object-cover object-center min-[768px]:min-h-[18rem] min-[1020px]:min-h-0"
						loading="lazy"
						decoding="async"
					/>
				</figure>

				<div
					class="rounded-[1.5rem] bg-feature px-5 py-6 text-white min-[375px]:rounded-[1.75rem] min-[375px]:px-6 min-[375px]:py-7 min-[1020px]:rounded-[2rem] min-[1020px]:px-7 min-[1020px]:py-8"
				>
					<div
						class="grid grid-cols-1 gap-6 min-[480px]:grid-cols-3 min-[480px]:gap-4 min-[1020px]:gap-5"
					>
						<div>
							<h3 class="m-0 font-display text-[1.15rem] font-bold leading-snug tracking-[-0.02em] min-[375px]:text-[1.25rem]">
								{CONTACT_HOURS.title}
							</h3>
							<ul class="m-0 mt-3.5 flex list-none flex-col gap-5 p-0">
								{#each CONTACT_HOURS.entries as entry}
									<li class="m-0">
										<p class="m-0 font-body text-[0.9375rem] font-normal leading-snug text-white/90 min-[375px]:text-[1rem]">
											{entry.days}
										</p>
										<p
											class="m-0 mt-1 font-display text-[1.2rem] font-bold leading-none tracking-[-0.02em] text-white min-[375px]:text-[1.35rem]"
										>
											{entry.hours}
										</p>
									</li>
								{/each}
							</ul>
						</div>

						<div>
							<h3 class="m-0 font-display text-[1.15rem] font-bold leading-snug tracking-[-0.02em] min-[375px]:text-[1.25rem]">
								{CONTACT_LOCATION.title}
							</h3>
							<ul class="m-0 mt-3.5 list-none space-y-1.5 p-0">
								{#each CONTACT_LOCATION.lines as line}
									<li class="font-body text-[0.9375rem] font-normal leading-snug text-white/90 min-[375px]:text-[1rem]">
										{line}
									</li>
								{/each}
							</ul>
						</div>

						<div>
							<h3 class="m-0 font-display text-[1.15rem] font-bold leading-snug tracking-[-0.02em] min-[375px]:text-[1.25rem]">
								{CONTACT_SUPPORT.title}
							</h3>
							<ul class="m-0 mt-3.5 list-none space-y-1.5 p-0">
								<li class="font-body text-[0.9375rem] font-normal leading-snug text-white/90 min-[375px]:text-[1rem]">
									{CONTACT_SUPPORT.email.label}
									<a
										href={CONTACT_SUPPORT.email.href}
										class="text-white/90 no-underline transition hover:text-white"
									>
										{CONTACT_SUPPORT.email.value}
									</a>
								</li>
								<li class="font-body text-[0.9375rem] font-normal leading-snug text-white/90 min-[375px]:text-[1rem]">
									{CONTACT_SUPPORT.phone.label}
									<a
										href={CONTACT_SUPPORT.phone.href}
										class="text-white/90 no-underline transition hover:text-white"
									>
										{CONTACT_SUPPORT.phone.value}
									</a>
								</li>
							</ul>

							<ul class="m-0 mt-5 flex list-none items-center gap-3.5 p-0" aria-label="Social links">
								{#each CONTACT_SOCIALS as social}
									<li>
										<a
											href={social.href}
											class="inline-flex size-6 items-center justify-center text-white transition hover:text-white/80"
											aria-label={social.label}
											target="_blank"
											rel="noopener noreferrer"
										>
											<SocialIcon name={social.id} class="size-5" />
										</a>
									</li>
								{/each}
							</ul>
						</div>
					</div>
				</div>
			</div>

			<!-- Right: contact form - height matches left column; message grows to fill bottom gap -->
			<div
				class="flex h-full flex-col rounded-[1.5rem] bg-feature px-7 py-8 text-white min-[375px]:rounded-[1.75rem] min-[375px]:px-10 min-[375px]:py-11 min-[768px]:px-14 min-[768px]:py-13 min-[1020px]:rounded-[2rem] min-[1020px]:px-16 min-[1020px]:py-14"
			>
				<header class="mb-5 shrink-0 min-[375px]:mb-6">
					<h2
						id={CONTACT_LAYOUT.headingId}
						class="m-0 font-display text-[clamp(1.85rem,3.5vw,2.5rem)] font-bold leading-none tracking-[-0.03em]"
					>
						{CONTACT_HEADING}
					</h2>
					<p class="mt-3 mb-0 font-body text-[0.9375rem] font-normal leading-relaxed text-white/85 min-[375px]:text-[1rem]">
						{CONTACT_SUBTITLE}
					</p>
				</header>

				<form class="flex min-h-0 flex-1 flex-col gap-3.5 min-[375px]:gap-4" action="/book-appointment" method="get">
					<label class="sr-only" for="contact-name">{CONTACT_FORM.namePlaceholder}</label>
					<input
						id="contact-name"
						name="name"
						type="text"
						autocomplete="name"
						placeholder={CONTACT_FORM.namePlaceholder}
						class={fieldClass}
					/>

					<label class="sr-only" for="contact-email">{CONTACT_FORM.emailPlaceholder}</label>
					<input
						id="contact-email"
						name="email"
						type="email"
						autocomplete="email"
						placeholder={CONTACT_FORM.emailPlaceholder}
						class={fieldClass}
					/>

					<div class="relative shrink-0">
						<label class="sr-only" for="contact-date">{CONTACT_FORM.datePlaceholder}</label>
						<input
							id="contact-date"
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
						<label class="sr-only" for="contact-service">{CONTACT_FORM.servicePlaceholder}</label>
						<select
							id="contact-service"
							name="service"
							class="{fieldClass} appearance-none pr-12"
						>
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

					<label class="sr-only" for="contact-message">{CONTACT_FORM.messagePlaceholder}</label>
					<textarea
						id="contact-message"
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
	</div>
</section>
