<script lang="ts">
	import { t, l } from '#lib/i18n/index.js';
	import { getProductQuery } from '#lib/medusa/catalog.remote.js';
	import { getSavedProductIds } from '#lib/medusa/wishlist.remote.js';
	import { formatPrice, PRODUCT_FIELDS, toCatalogProduct } from '#lib/medusa/catalog.js';
	import { wishlist } from '#lib/medusa/wishlist-state.svelte.js';
	import { safe } from '#lib/medusa/safe.js';
	import { getPriceDisplayContext } from '#lib/medusa/price-display.svelte.js';
	import ProductMedia from '#lib/components/ProductMedia.svelte';
	import { Metadata } from '#lib/components/ui/seo/index.js';

	const priceDisplay = getPriceDisplayContext();
	let removedIds = $state<string[]>([]);
	let actionError = $state(false);

	const result = $derived(
		await safe(async () => {
			const saved = await getSavedProductIds();
			if (!saved.signedIn) return { signedIn: false, products: [] };

			const products = await Promise.all(
				saved.productIds.slice(0, 100).map((id) =>
					getProductQuery({ id, fields: PRODUCT_FIELDS }).catch(() => null)
				)
			);
			return {
				signedIn: true,
				products: products.filter((product) => product !== null).map((product) => toCatalogProduct(product, priceDisplay.withoutVat))
			};
		})
	);

	const products = $derived((result.data?.products ?? []).filter((product) => !removedIds.includes(product.id)));

	async function remove(productId: string) {
		actionError = false;
		const outcome = await wishlist.set(productId, false);
		if (outcome === 'removed') removedIds = [...removedIds, productId];
		else actionError = true;
	}
</script>

<Metadata config={{ title: t('Wishlist'), noindex: true }} />

<div class="min-h-screen bg-white">
	<section class="border-b border-gray-200 py-16 md:py-24">
		<div class="mx-auto max-w-7xl px-6 md:px-12">
			<p class="mb-3 text-xs uppercase tracking-[0.25em] text-gray-500">{t('Your collection')}</p>
			<h1 class="font-serif text-4xl md:text-6xl">{t('Wishlist')}</h1>
			<p class="mt-4 text-sm text-gray-600">{t('Pieces you love, saved for later')}</p>
		</div>
	</section>

	<section class="mx-auto max-w-7xl px-6 py-12 md:px-12 md:py-16">
		{#if result.error}
			<p role="alert" class="py-16 text-center text-sm text-gray-600">
				{t('Your wishlist could not be loaded right now.')}
			</p>
		{:else if !result.data?.signedIn}
			<div class="py-16 text-center">
				<p class="font-serif text-2xl">{t('Sign in to view your wishlist')}</p>
				<p class="mx-auto mt-3 max-w-md text-sm leading-relaxed text-gray-600">
					{t('Sign in to see the pieces you have saved.')}
				</p>
				<a href={l('/account?auth=login')} class="mt-7 inline-block bg-gray-900 px-8 py-3 text-xs uppercase tracking-[0.2em] text-white hover:bg-gray-800">
					{t('Sign In')}
				</a>
			</div>
		{:else if products.length === 0}
			<div class="py-16 text-center">
				<p class="font-serif text-2xl">{t('Nothing saved yet.')}</p>
				<p class="mx-auto mt-3 max-w-md text-sm leading-relaxed text-gray-600">
					{t('Nothing saved yet. Tap “Save for Later” on a piece you love.')}
				</p>
				<a href={l('/shop')} class="mt-7 inline-block border-2 border-gray-900 px-8 py-3 text-xs uppercase tracking-[0.2em] hover:bg-gray-900 hover:text-white">
					{t('Explore Collection')}
				</a>
			</div>
		{:else}
			{#if actionError}
				<p role="alert" class="mb-6 text-sm text-red-700">{t('Could not update your wishlist. Please try again.')}</p>
			{/if}
			<div class="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-8 lg:grid-cols-4">
				{#each products as product (product.id)}
					<div class="group">
						<a href={l(`/product/${product.handle}`)} class="block">
							<div class="mb-4 aspect-[4/5] overflow-hidden bg-gray-100">
								<ProductMedia src={product.media[0]} poster={product.images[0]} alt={product.name} />
							</div>
							<h2 class="text-sm transition-opacity group-hover:opacity-70">{product.name}</h2>
							<p class="mt-1 text-sm text-gray-600">{formatPrice(product.price, product.currency)}</p>
						</a>
						<button
							type="button"
							onclick={() => remove(product.id)}
							disabled={wishlist.busy === product.id}
							class="mt-3 text-xs uppercase tracking-[0.15em] underline underline-offset-4 disabled:opacity-50"
						>
							{t('Remove')}
						</button>
					</div>
				{/each}
			</div>
		{/if}
	</section>
</div>
