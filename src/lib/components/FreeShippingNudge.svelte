<script lang="ts">
	import { t, l } from '#lib/i18n/index.js'
	import { formatPrice } from '#lib/medusa/catalog.js'
	import X from '@lucide/svelte/icons/x'

	let {
		itemTotal = 0,
		currency = 'eur',
		shippingOptions = [],
		error = false
	}: { itemTotal?: number; currency?: string; shippingOptions?: unknown[]; error?: boolean } = $props()

	let dismissed = $state(false)

	function record(value: unknown): Record<string, unknown> | null {
		return typeof value === 'object' && value !== null && !Array.isArray(value)
			? (value as Record<string, unknown>)
			: null
	}

	const rule = $derived.by(() => {
		for (const optionValue of shippingOptions) {
			const option = record(optionValue)
			if (!option?.calculated_price || !Array.isArray(option.prices)) continue
			for (const priceValue of option.prices) {
				const price = record(priceValue)
				if (
					typeof price?.currency_code !== 'string' ||
					price.currency_code.toLowerCase() !== currency.toLowerCase() ||
					price.amount !== 0 ||
					!Array.isArray(price.price_rules)
				) {
					continue
				}
				const found = price.price_rules
					.map(record)
					.find((priceRule) => priceRule?.attribute === 'item_total')
				const threshold = Number(found?.value)
				if (found && Number.isFinite(threshold)) {
					return {
						threshold,
						operator: typeof found.operator === 'string' ? found.operator : ''
					}
				}
			}
		}
		return null
	})

	const qualifies = $derived.by(() => {
		if (!rule) return false
		switch (rule.operator) {
			case 'gt': return itemTotal > rule.threshold
			case 'gte': return itemTotal >= rule.threshold
			case 'lt': return itemTotal < rule.threshold
			case 'lte': return itemTotal <= rule.threshold
			default: return itemTotal === rule.threshold
		}
	})

	const remaining = $derived(Math.max(0, rule ? rule.threshold - itemTotal : 0))
	const progress = $derived(rule && rule.threshold > 0 ? Math.min(100, (itemTotal / rule.threshold) * 100) : 0)
	const visible = $derived(!dismissed && itemTotal > 0 && (error || (rule !== null && !qualifies)))
</script>

{#if visible}
	<aside
		role={error ? 'status' : 'region'}
		aria-label={t('Free shipping')}
		class="fixed bottom-4 right-4 z-[60] w-[min(24rem,calc(100vw-2rem))] border border-gray-200 bg-white p-5 shadow-xl"
	>
		<div class="flex items-start justify-between gap-4">
			<div>
				<p class="text-xs uppercase tracking-[0.18em] text-gray-500">{t('Free shipping')}</p>
				{#if error}
					<p class="mt-2 text-sm text-gray-700">{t('Free shipping details are unavailable right now.')}</p>
				{:else if rule && ['gt', 'gte'].includes(rule.operator) && remaining > 0}
					<p class="mt-2 text-sm text-gray-900">
						{t('Add {amount} more to unlock free shipping.', { amount: formatPrice(remaining, currency) })}
					</p>
					<div
						role="progressbar"
						aria-label={t('Free shipping progress')}
						aria-valuemin="0"
						aria-valuemax="100"
						aria-valuenow={Math.round(progress)}
						class="mt-3 h-1.5 overflow-hidden bg-gray-200"
					>
						<div class="h-full bg-gray-900 transition-[width]" style="width: {progress}%"></div>
					</div>
				{:else if rule && ['lt', 'lte'].includes(rule.operator)}
					<p class="mt-2 text-sm text-gray-700">{t('Free shipping is not available for this order total.')}</p>
				{:else if rule?.operator === 'gt'}
					<p class="mt-2 text-sm text-gray-900">{t('Add more to unlock free shipping.')}</p>
				{:else if rule}
					<p class="mt-2 text-sm text-gray-700">
						{t('Free shipping applies to orders of {amount}.', { amount: formatPrice(rule.threshold, currency) })}
					</p>
				{/if}
				<a href={l('/shop')} class="mt-3 inline-block text-xs uppercase tracking-[0.14em] underline underline-offset-4">
					{t('Continue shopping')}
				</a>
			</div>
			<button
				type="button"
				aria-label={t('Dismiss')}
				onclick={() => (dismissed = true)}
				class="shrink-0 text-gray-500 transition-colors hover:text-gray-900"
			>
				<X class="h-4 w-4" />
			</button>
		</div>
	</aside>
{/if}
