<script lang="ts">
	import { t, l } from '#lib/i18n/index.js';
	import { getProductsQuery } from '#lib/medusa/catalog.remote.js';
	import { formatPrice, PRODUCT_FIELDS, toCatalogProduct } from '#lib/medusa/catalog.js';
	import { safe } from '#lib/medusa/safe.js';
	import { getPriceDisplayContext } from '#lib/medusa/price-display.svelte.js';
	import { priceForDisplay, type TaxCalculatedPrice } from '#lib/medusa/price-display.js';
	import ProductMedia from '#lib/components/ProductMedia.svelte';
	import { Metadata } from '#lib/components/ui/seo/index.js';

	const priceDisplay = getPriceDisplayContext();

	const result = $derived(
		await safe(async () => {
			const { products } = await getProductsQuery({ limit: 100, fields: PRODUCT_FIELDS });
			return products.flatMap((raw) => {
				const saleVariants = (raw.variants ?? [])
					.map((variant) => priceForDisplay(variant.calculated_price, priceDisplay.withoutVat))
					.filter((price): price is TaxCalculatedPrice & { calculated_amount: number; original_amount: number } =>
							price?.calculated_price?.price_list_type === 'sale' &&
							typeof price.calculated_amount === 'number' &&
							typeof price.original_amount === 'number' &&
							price.calculated_amount < price.original_amount
					);

				if (!saleVariants.length) return [];

				const lowestSale = saleVariants.reduce((lowest, price) =>
					price.calculated_amount < lowest.calculated_amount ? price : lowest
				);

				return [{
					product: toCatalogProduct(raw, priceDisplay.withoutVat),
					salePrice: lowestSale.calculated_amount,
					originalPrice: lowestSale.original_amount
				}];
			});
		})
	);

	const offers = $derived(result.data ?? []);
</script>

<Metadata config={{ title: t('Offers'), description: t('Selected Wild Coral pieces at special prices.') }} />

<div class="min-h-screen bg-white">
	<section class="border-b border-gray-200 py-20 md:py-28">
		<div class="mx-auto max-w-7xl px-6 md:px-12">
			<p class="mb-4 text-xs uppercase tracking-[0.25em] text-gray-500">Wild Coral</p>
			<h1 class="font-serif text-5xl md:text-7xl">{t('Offers')}</h1>
			<p class="mt-5 max-w-xl text-base leading-relaxed text-gray-600">{t('Selected Wild Coral pieces at special prices.')}</p>
		</div>
	</section>

	<section class="mx-auto max-w-7xl px-6 py-12 md:px-12 md:py-16">
		{#if result.error}
			<p role="alert" class="py-16 text-center text-sm text-gray-600">
				{t('Offers could not be loaded right now.')}
			</p>
		{:else if offers.length === 0}
			<div class="py-16 text-center">
				<h2 class="font-serif text-2xl">{t('No offers at the moment')}</h2>
				<p class="mt-3 text-sm text-gray-600">{t('Explore the collection and discover your next favorite piece.')}</p>
				<a href={l('/shop')} class="mt-7 inline-block border-2 border-gray-900 px-8 py-3 text-xs uppercase tracking-[0.2em] hover:bg-gray-900 hover:text-white">
					{t('All Swimwear')}
				</a>
			</div>
		{:else}
			<p class="mb-7 text-sm text-gray-600">{t('{count} offer|{count} offers', { count: offers.length })}</p>
			<div class="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-8 lg:grid-cols-4">
				{#each offers as offer (offer.product.id)}
					<a href={l(`/product/${offer.product.handle}`)} class="group">
						<div class="relative mb-4 aspect-[4/5] overflow-hidden bg-gray-100">
							<ProductMedia
								src={offer.product.media[0]}
								poster={offer.product.images[0]}
								alt={offer.product.name}
							/>
							<span class="absolute left-3 top-3 bg-white px-3 py-1 text-[10px] uppercase tracking-[0.18em]">
								{t('Offer')}
							</span>
						</div>
						<h2 class="text-sm transition-opacity group-hover:opacity-70">{offer.product.name}</h2>
						<p class="mt-1 flex gap-2 text-sm">
							<span class="font-medium">{formatPrice(offer.salePrice, offer.product.currency)}</span>
							<span class="text-gray-500 line-through">{formatPrice(offer.originalPrice, offer.product.currency)}</span>
						</p>
					</a>
				{/each}
			</div>
		{/if}
	</section>
</div>
