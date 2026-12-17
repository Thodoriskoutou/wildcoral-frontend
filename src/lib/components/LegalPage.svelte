<script lang="ts">
	import type { Snippet } from 'svelte'
	import { t, l } from '#lib/i18n/index.js'
	import { Metadata } from '#lib/components/ui/seo/index.js'

	let { title, children }: { title: string; children: Snippet } = $props()
</script>

<Metadata config={{ title, description: t('Store information and policies for Wild Coral customers.') }} />

<div class="bg-white">
	<header class="border-b border-gray-200 py-14 md:py-20">
		<div class="mx-auto max-w-7xl px-6 md:px-12 lg:px-20">
			<a href={l('/')} class="mb-8 inline-block text-xs uppercase tracking-[0.2em] text-gray-500 underline underline-offset-4 hover:text-gray-900">
				{t('Back to home')}
			</a>
			<p class="mb-4 text-xs uppercase tracking-[0.3em] text-gray-500">{t('Wild Coral · Customer information')}</p>
			<h1 class="max-w-4xl font-serif text-4xl md:text-6xl">{title}</h1>
			<p class="mt-5 text-sm text-gray-500">{t('Last updated: December 17, 2026')}</p>
		</div>
	</header>

	<div class="mx-auto max-w-4xl px-6 py-12 md:px-12 md:py-16">
		<div class="space-y-10 text-sm leading-7 text-gray-700 [&_h2]:mb-3 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:text-gray-950 [&_a]:underline [&_a]:underline-offset-4">
			{@render children()}
		</div>
		<div class="mt-14 border-t border-gray-200 pt-8 text-sm text-gray-600">
			<p>{t('Questions about these policies? Contact our team.')}</p>
			<a href={l('/contact')} class="mt-3 inline-block text-gray-950 underline underline-offset-4">{t('Contact Us')}</a>
		</div>
	</div>
</div>
