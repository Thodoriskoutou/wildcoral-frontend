<script lang="ts">
	import { onMount } from 'svelte'
	import { page } from '$app/state'
	import { confirmCustomerEmail } from '#lib/medusa/customer-auth.remote.js'
	import { l, t } from '#lib/i18n/index.js'
	import { Metadata } from '#lib/components/ui/seo/index.js'

	let status = $state<'confirming' | 'success' | 'failed'>('confirming')

	onMount(async () => {
		const token = page.url.searchParams.get('token')
		if (!token) {
			status = 'failed'
			return
		}

		try {
			const result = await confirmCustomerEmail({ token })
			status = result.ok ? 'success' : 'failed'
		} catch {
			status = 'failed'
		}
	})
</script>

<svelte:head>
	<meta name="referrer" content="no-referrer" />
</svelte:head>

<Metadata config={{ title: t('Verify your email address'), noindex: true }} />

<section class="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 text-center">
	<h1 class="font-serif text-4xl">{t('Verify your email address')}</h1>
	{#if status === 'confirming'}
		<p class="mt-5 text-sm text-gray-600">{t('Confirming your email address…')}</p>
	{:else if status === 'success'}
		<p class="mt-5 text-sm text-gray-600">{t('Your email address is verified. Sign in to finish setting up your account.')}</p>
		<a href={l('/account')} class="mt-8 border-2 border-gray-900 px-8 py-3 text-sm uppercase tracking-[0.2em]">
			{t('Sign in')}
		</a>
	{:else}
		<p class="mt-5 text-sm text-gray-600">{t('This verification link is missing, expired, or has already been used.')}</p>
		<a href={l('/account')} class="mt-8 border-2 border-gray-900 px-8 py-3 text-sm uppercase tracking-[0.2em]">
			{t('Back to account')}
		</a>
	{/if}
</section>
