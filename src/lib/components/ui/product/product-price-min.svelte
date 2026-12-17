<script lang="ts">
	import { formatLocale } from '#lib/i18n/index.js'
	import { cn } from '#lib/utils.js'
	import { getProductContext } from './ctx.svelte.js'
	import { formatPrice } from './format-price.js'
	import { getPriceDisplayContext } from '#lib/medusa/price-display.svelte.js'
	import { priceForDisplay } from '#lib/medusa/price-display.js'

	// The lowest variant price. Scalar and unstyled beyond a class hook so consumers can lay a
	// range out however they like (`From <PriceMin />`, `<PriceMin /> – <PriceMax />`, …).
	let { class: className = '', locale = formatLocale() }: { class?: string; locale?: string } = $props()
	const ctx = getProductContext()
	const priceDisplay = getPriceDisplayContext()
	const formatted = $derived(formatPrice(priceForDisplay(ctx.priceMin, priceDisplay.withoutVat), locale))
</script>

{#if formatted}
	<span data-product-price-min class={cn('', className)}>{formatted}</span>
{/if}
