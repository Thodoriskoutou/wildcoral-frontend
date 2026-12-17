<script lang="ts">
	import { formatLocale } from '#lib/i18n/index.js'
	import { cn } from '#lib/utils.js'
	import { getProductContext } from './ctx.svelte.js'
	import { formatPrice } from './format-price.js'
	import { getPriceDisplayContext } from '#lib/medusa/price-display.svelte.js'
	import { priceForDisplay } from '#lib/medusa/price-display.js'

	// The highest variant price. See PriceMin.
	let { class: className = '', locale = formatLocale() }: { class?: string; locale?: string } = $props()
	const ctx = getProductContext()
	const priceDisplay = getPriceDisplayContext()
	const formatted = $derived(formatPrice(priceForDisplay(ctx.priceMax, priceDisplay.withoutVat), locale))
</script>

{#if formatted}
	<span data-product-price-max class={cn('', className)}>{formatted}</span>
{/if}
