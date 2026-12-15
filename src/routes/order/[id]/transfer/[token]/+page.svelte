<script lang="ts">
	import { page } from '$app/state';
	import { t } from '#lib/i18n/index.js';
	import { decideOrderTransfer } from '#lib/medusa/transfers.remote.js';
	import { Metadata } from '#lib/components/ui/seo/index.js';

	let decision = $state<'accept' | 'decline' | null>(null);
	let pending = $state<'accept' | 'decline' | null>(null);
	let failed = $state(false);

	async function decide(next: 'accept' | 'decline') {
		if (pending || decision) return;
		pending = next;
		failed = false;
		try {
			await decideOrderTransfer({
				orderId: page.params.id ?? '',
				token: page.params.token ?? '',
				decision: next
			});
			decision = next;
		} catch {
			failed = true;
		} finally {
			pending = null;
		}
	}
</script>

<Metadata config={{ title: t('Order transfer'), noindex: true }} />

<div class="mx-auto flex min-h-[70vh] max-w-xl flex-col justify-center px-6 py-16">
	<h1 class="font-serif text-3xl">{t('Order transfer')}</h1>
	<p class="mt-4 text-sm leading-relaxed text-gray-600">
		{t('Choose whether to accept or decline transferring this order to your account.')}
	</p>

	{#if decision}
		<p role="status" class="mt-8 text-sm text-green-800">
			{decision === 'accept' ? t('Order transfer accepted.') : t('Order transfer declined.')}
		</p>
	{:else}
		<div class="mt-8 flex flex-wrap gap-4">
			<button
				type="button"
				onclick={() => decide('accept')}
				disabled={!!pending}
				class="bg-gray-900 px-7 py-3 text-xs uppercase tracking-[0.15em] text-white hover:bg-gray-800 disabled:opacity-50"
			>
				{pending === 'accept' ? t('Processing…') : t('Accept transfer')}
			</button>
			<button
				type="button"
				onclick={() => decide('decline')}
				disabled={!!pending}
				class="border-2 border-gray-900 px-7 py-3 text-xs uppercase tracking-[0.15em] hover:bg-gray-100 disabled:opacity-50"
			>
				{pending === 'decline' ? t('Processing…') : t('Decline transfer')}
			</button>
		</div>
		{#if failed}
			<p role="alert" class="mt-5 text-sm text-red-700">{t('This transfer link is invalid or has expired.')}</p>
		{/if}
	{/if}
</div>
