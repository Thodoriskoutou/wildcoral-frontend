<script lang="ts">
	import { t, formatLocale } from '#lib/i18n/index.js'
	import { cn } from '#lib/utils.js'
	import { getCheckoutContext } from './ctx.svelte.js'
	import { formatPrice } from './format-price.js'
	import { getPriceDisplayContext } from '#lib/medusa/price-display.svelte.js'

	let { class: className = '', label, locale = formatLocale() }: { class?: string; label?: string; locale?: string } = $props()

	const ctx = getCheckoutContext()
	const amount = $derived(ctx.cart?.tax_total)
	const formatted = $derived(formatPrice(amount, ctx.cart?.currency_code ?? 'usd', locale))
	const priceDisplay = getPriceDisplayContext()
	const displayedLabel = $derived(label ?? t('VAT'))
</script>

{#if priceDisplay.withoutVat && typeof amount === 'number' && amount > 0 && formatted}
	<div data-checkout-summary-tax class={cn('flex justify-between', className)}>
		<dt>{displayedLabel}</dt>
		<dd>{formatted}</dd>
	</div>
{/if}
