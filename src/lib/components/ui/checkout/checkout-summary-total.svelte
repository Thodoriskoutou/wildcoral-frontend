<script lang="ts">
	import { t, formatLocale } from '#lib/i18n/index.js'
	import { cn } from '#lib/utils.js'
	import { getCheckoutContext } from './ctx.svelte.js'
	import { formatPrice } from './format-price.js'
	import { getPriceDisplayContext } from '#lib/medusa/price-display.svelte.js'

	let { class: className = '', label = t('Total'), locale = formatLocale() }: { class?: string; label?: string; locale?: string } = $props()

	const ctx = getCheckoutContext()
	const amount = $derived(ctx.cart?.total)
	const formatted = $derived(formatPrice(amount, ctx.cart?.currency_code ?? 'usd', locale))
	const taxAmount = $derived(ctx.cart?.tax_total)
	const formattedTax = $derived(formatPrice(taxAmount, ctx.cart?.currency_code ?? 'usd', locale))
	const priceDisplay = getPriceDisplayContext()
</script>

{#if formatted}
	<div data-checkout-summary-total class={cn('border-t pt-2', className)}>
		<div class="flex justify-between text-base font-semibold">
			<dt>{label}</dt>
			<dd>{formatted}</dd>
		</div>
		{#if !priceDisplay.withoutVat && typeof taxAmount === 'number' && taxAmount > 0 && formattedTax}
			<p class="mt-1 text-right text-xs font-normal text-muted-foreground">{t('Includes VAT: {amount}', { amount: formattedTax })}</p>
		{/if}
	</div>
{/if}
