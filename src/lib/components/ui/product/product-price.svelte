<script lang="ts">
	import { formatLocale, t } from '#lib/i18n/index.js'
	import { cn } from '#lib/utils.js'
	import { getProductContext } from './ctx.svelte.js'
	import { formatPrice } from './format-price.js'
	import { getPriceDisplayContext } from '#lib/medusa/price-display.svelte.js'
	import { priceForDisplay, vatRateOf } from '#lib/medusa/price-display.js'

	let { class: className = '', locale = formatLocale() }: { class?: string; locale?: string } = $props()
	const ctx = getProductContext()
	const priceDisplay = getPriceDisplayContext()

	const rawPrice = $derived(ctx.selectedVariant?.calculated_price)
	const price = $derived(priceForDisplay(rawPrice, priceDisplay.withoutVat))
	// Empty when there's no price (e.g. the SDK omits calculated_price when no pricing region
	// is resolved). Render nothing in that case rather than an empty price line.
	const formatted = $derived(formatPrice(price, locale))
	const onSale = $derived(price?.calculated_amount != null && price?.original_amount != null && price.calculated_amount < price.original_amount)
	const vatRate = $derived(vatRateOf(rawPrice))
	const formattedRate = $derived(vatRate === null ? null : new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(vatRate))
	const vatLabel = $derived(
		priceDisplay.withoutVat
			? formattedRate === null ? t('Plus VAT') : t('Plus {rate}% VAT', { rate: formattedRate })
			: formattedRate === null ? '' : t('VAT included ({rate}% VAT)', { rate: formattedRate })
	)
</script>

{#if formatted}
	<p class={cn('flex items-baseline gap-2', className)}>
		<span class="text-2xl">{formatted}</span>
		{#if onSale}
			<s data-original class="text-sm text-muted-foreground">
				{formatPrice({ ...price, calculated_amount: price?.original_amount }, locale)}
			</s>
		{/if}
	</p>
	{#if vatLabel}
		<p class="text-xs text-muted-foreground">{vatLabel}</p>
	{/if}
{/if}
