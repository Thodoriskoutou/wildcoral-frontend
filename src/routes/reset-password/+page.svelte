<script lang="ts">
	import { page } from '$app/state'
	import * as Auth from '#lib/components/ui/auth/index.js'
	import { Metadata } from '#lib/components/ui/seo/index.js'
	import { l, t } from '#lib/i18n/index.js'

	const token = $derived(page.url.searchParams.get('token') ?? '')
	let done = $state(false)
	const labelClass = 'text-xs tracking-[0.2em] uppercase block mb-2 text-gray-700'
	const inputClass = 'w-full border-2 border-gray-300 px-4 py-3 text-sm outline-none focus:border-gray-900 transition-colors'
	const submitClass = 'w-full bg-gray-900 text-white py-4 text-sm tracking-[0.2em] uppercase hover:bg-gray-800 transition-all'
</script>

<svelte:head>
	<meta name="referrer" content="no-referrer" />
</svelte:head>

<Metadata config={{ title: t('Choose a new password'), noindex: true }} />

<section class="mx-auto flex min-h-[60vh] max-w-xl flex-col justify-center px-6">
	<h1 class="font-serif text-4xl">{t('Choose a new password')}</h1>
	{#if !token}
		<p class="mt-5 text-sm text-gray-600">{t('This password reset link is invalid or has expired.')}</p>
		<a href={l('/account')} class="mt-8 text-sm underline">{t('Back to account')}</a>
	{:else if done}
		<p class="mt-5 text-sm text-gray-600">{t('Your password has been updated.')}</p>
		<a href={l('/account')} class="mt-8 text-sm underline">{t('Sign in')}</a>
	{:else}
		<p class="mt-5 text-sm text-gray-600">{t('Enter a new password for your account.')}</p>
		<Auth.ResetForm {token} class="mt-8 space-y-6" onsuccess={() => (done = true)}>
			<Auth.Field name="password">
				<Auth.Label class={labelClass}>{t('New password')}</Auth.Label>
				<Auth.Input type="password" autocomplete="new-password" minlength={8} class={inputClass} />
				<Auth.Error />
			</Auth.Field>
			<Auth.Field name="confirm">
				<Auth.Label class={labelClass}>{t('Confirm new password')}</Auth.Label>
				<Auth.Input type="password" autocomplete="new-password" minlength={8} class={inputClass} />
				<Auth.Error />
			</Auth.Field>
			<Auth.Error />
			<Auth.Submit class={submitClass}>{t('Set new password')}</Auth.Submit>
		</Auth.ResetForm>
	{/if}
</section>
