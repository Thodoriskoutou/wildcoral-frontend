<script lang="ts">
	import { t, l, localized, getLocale, localizePath, pathOf, locales, localeNames, localeShort, type Locale } from '#lib/i18n/index.js';
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { building } from '$app/environment';
	import { getCart } from 'sveltekit-medusa-sdk/cart';
	import { getProductCategoriesQuery } from '#lib/medusa/catalog.remote.js';
	import type { ContentItem } from 'medusa-js-sdk';
	import { listJournalItems } from '#lib/medusa/journal.js';
	import { SITE_NAME, SITE_URL } from '$app/env/public';
	import { MetaProvider } from '#lib/components/ui/seo/index.js';
	import * as Auth from '#lib/components/ui/auth/index.js';
	import { site } from '#lib/site.js';
	import SocialIcon, { type SocialNetwork } from '#lib/components/icons/SocialIcon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import ScrollProgressBar from '#lib/components/ScrollProgressBar.svelte';
	import CookieConsent from '#lib/components/CookieConsent.svelte';
	import ShoppingBag from '@lucide/svelte/icons/shopping-bag';
	import Search from '@lucide/svelte/icons/search';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Menu from '@lucide/svelte/icons/menu';
	import X from '@lucide/svelte/icons/x';
	import User from '@lucide/svelte/icons/user';

	let { children } = $props();

	// Owner settings from src/lib/site.ts: empty values simply hide the matching link.
	const contactHref = '/contact';
	// Social icons: a URL makes a link, '' shows the icon dimmed until the link is added, and a
	// network that isn't in site.social isn't shown (see src/lib/site.ts).
	const socialNetworks = Object.entries(site.social) as [SocialNetwork, string][];
	const networkLabel = (network: string) => network.charAt(0).toUpperCase() + network.slice(1);

	// Header badge: read without awaiting so the header never blocks rendering (or fails) if Medusa
	// is unreachable. `addToCart` and the other cart commands update this same query in place.
	const cartQuery = building ? null : getCart();
	const cartCount = $derived(cartQuery?.current?.items?.reduce((n, item) => n + item.quantity, 0) ?? 0);

	// Menu + footer "Shop" links come from the categories managed in the Medusa admin (top level
	// only, in the admin's rank order). Also read without awaiting, for the same reason as the cart.
	const categoriesQuery = building ? null : getProductCategoriesQuery({ limit: 50, fields: 'id,name,handle,rank,parent_category_id' });
	const shopCategories = $derived(
		(categoriesQuery?.current?.product_categories ?? [])
			.filter((c) => !c.parent_category_id)
			.slice()
			.sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
	);

	// The three newest Journal posts for the menu and footer, in the visitor's language. Loaded after the
	// page appears, so a missing collection or an unreachable Medusa just leaves the "All Stories" link on its own.
	let storyItems = $state<ContentItem[]>([]);
	$effect(() => {
		listJournalItems(12).then(
			(items) => (storyItems = items),
			() => {}
		);
	});
	const latestStories = $derived(
		storyItems
			.slice()
			.sort((a, b) => Date.parse(b.published_at ?? b.created_at) - Date.parse(a.published_at ?? a.created_at))
			.slice(0, 3)
	);

	let scrolled = $state(false);
	let scrollOpacity = $state(0);
	let menuOpen = $state(false);
	let searchOpen = $state(false);
	let searchQuery = $state('');
	let searchInput = $state<HTMLInputElement>();

	let isHomePage = $derived(pathOf(page.url.pathname) === '/');

	// The same page in the other language. `?lang=` also remembers the choice (see src/hooks.server.ts),
	// and `data-sveltekit-reload` below reloads the page so everything is fetched in that language.
	const currentLocale = $derived(getLocale());
	function switchHref(code: Locale) {
		if (building) return localizePath(pathOf(page.url.pathname), code);
		const query = new URLSearchParams(page.url.search);
		query.set('lang', code);
		return `${localizePath(pathOf(page.url.pathname), code)}?${query}${page.url.hash}`;
	}

	$effect(() => {
		const handleScroll = () => {
			const scrollY = window.scrollY;
			scrolled = scrollY > 50;
			scrollOpacity = Math.min(scrollY / 200, 1);
		};
		window.addEventListener('scroll', handleScroll);
		return () => window.removeEventListener('scroll', handleScroll);
	});

	function handleSearch(e: SubmitEvent) {
		e.preventDefault();
		if (searchQuery.trim()) {
			goto(l(`/search?q=${encodeURIComponent(searchQuery)}`));
			searchOpen = false;
			searchQuery = '';
		}
	}

	function toggleMenu() {
		menuOpen = !menuOpen;
		if (!menuOpen) searchOpen = false;
	}

	function toggleSearch() {
		searchOpen = !searchOpen;
		if (!searchOpen) menuOpen = false;
	}

	let headerLight = $derived(isHomePage && !menuOpen && !searchOpen && scrollOpacity < 0.5);

	$effect(() => {
		if (searchOpen) searchInput?.focus({ preventScroll: true });
	});
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>

{#snippet languageSwitch(extraClass = '')}
	<nav aria-label={t('Language')} class="flex items-center gap-2 text-xs tracking-[0.2em] uppercase {extraClass}">
		{#each locales as code, i (code)}
			{#if i > 0}<span aria-hidden="true" class="opacity-40">/</span>{/if}
			<a
				href={switchHref(code)}
				hreflang={code}
				lang={code}
				title={localeNames[code]}
				data-sveltekit-reload
				aria-current={code === currentLocale ? 'true' : undefined}
				class={code === currentLocale ? 'font-semibold underline underline-offset-4' : 'hover:opacity-70 transition-opacity'}
			>
				{localeShort[code]}
			</a>
		{/each}
	</nav>
{/snippet}

<MetaProvider site={{ siteName: SITE_NAME, siteUrl: SITE_URL, titleTemplate: `%s | ${SITE_NAME}` }}>
<div class="min-h-screen bg-white flex flex-col">
	<ScrollProgressBar />

	<header
		class="fixed top-0 left-0 right-0 z-50 transition-all duration-300 		{menuOpen || searchOpen
			? 'bg-white border-b-2 border-gray-900'
			: scrolled && isHomePage
				? 'bg-white/80 backdrop-blur-md border-b border-gray-200/50'
				: isHomePage
					? 'bg-transparent'
					: 'bg-white border-b-2 border-gray-900'}"
	>
		<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
			<div class="hidden md:flex items-center justify-between py-6">
				<button
					onclick={toggleMenu}
					class="p-2 hover:opacity-70 transition-all duration-300 {headerLight
						? 'text-white'
						: 'text-gray-900'}"
				>
					{#if menuOpen}
						<X class="w-5 h-5" />
					{:else}
						<Menu class="w-5 h-5" />
					{/if}
					<span class="sr-only">{t('Menu')}</span>
				</button>

				<a href={l('/')} class="absolute left-1/2 transform -translate-x-1/2">
					<Logo variant={headerLight ? 'reverse' : 'normal'} width={240} />
				</a>

				<div
					class="flex items-center space-x-6 transition-all duration-300 {headerLight
						? 'text-white'
						: 'text-gray-900'}"
				>
					{@render languageSwitch()}
					<button
						onclick={toggleSearch}
						aria-expanded={searchOpen}
						aria-controls="site-search-panel"
						class="hover:opacity-70 transition-opacity"
					>
						{#if searchOpen}<X class="w-5 h-5" />{:else}<Search class="w-5 h-5" />{/if}
						<span class="sr-only">{searchOpen ? t('Close search') : t('Search')}</span>
					</button>
					<a href={l('/account')} class="hover:opacity-70 transition-opacity">
						<User class="w-5 h-5" />
						<span class="sr-only">{t('Account')}</span>
					</a>
					<a href={l('/cart')} class="relative hover:opacity-70 transition-opacity">
						<ShoppingBag class="w-5 h-5" />
						{#if cartCount > 0}
							<span
								class="absolute -top-1 -right-1 bg-gray-900 text-white text-xs w-4 h-4 flex items-center justify-center rounded-full"
							>
								{cartCount}
							</span>
						{/if}
						<span class="sr-only">{t('Cart')}</span>
					</a>
				</div>
			</div>

			<div class="md:hidden flex items-center justify-between py-4">
				<button
					onclick={toggleMenu}
					class="p-2 hover:opacity-70 transition-all duration-300 {headerLight
						? 'text-white'
						: 'text-gray-900'}"
				>
					{#if menuOpen}
						<X class="w-5 h-5" />
					{:else}
						<Menu class="w-5 h-5" />
					{/if}
					<span class="sr-only">{t('Menu')}</span>
				</button>

				<a href={l('/')} class="flex-1 flex justify-center">
					<Logo variant={headerLight ? 'reverse' : 'normal'} width={160} />
				</a>

				<div class="flex items-center gap-1">
				<button
					onclick={toggleSearch}
					aria-expanded={searchOpen}
					aria-controls="site-search-panel"
					class="p-2 hover:opacity-70 transition-all duration-300 {headerLight ? 'text-white' : 'text-gray-900'}"
				>
					{#if searchOpen}<X class="w-5 h-5" />{:else}<Search class="w-5 h-5" />{/if}
					<span class="sr-only">{searchOpen ? t('Close search') : t('Search')}</span>
				</button>
				<a
					href={l('/cart')}
					class="relative p-2 hover:opacity-70 transition-all duration-300 {headerLight
						? 'text-white'
						: 'text-gray-900'}"
				>
					<ShoppingBag class="w-5 h-5" />
					{#if cartCount > 0}
						<span
							class="absolute top-0 right-0 bg-gray-900 text-white text-xs w-4 h-4 flex items-center justify-center rounded-full"
						>
							{cartCount}
						</span>
					{/if}
					<span class="sr-only">{t('Cart')}</span>
				</a>
				</div>
			</div>
		</div>

		{#if searchOpen}
			<div
				id="site-search-panel"
				class="absolute left-0 right-0 top-full border-t border-gray-200 bg-white/95 shadow-luxury-lg backdrop-blur-xl animate-fade-in"
			>
				<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10 lg:px-8">
					<form role="search" method="get" action={l('/search')} onsubmit={handleSearch} class="mx-auto max-w-4xl">
						<label for="site-search-input" class="mb-3 block text-[11px] uppercase tracking-[0.3em] text-gray-500">
							{t('Search')}
						</label>
						<div class="flex items-center gap-3 border border-gray-300 bg-gray-50 px-4 py-2 transition-colors focus-within:border-gray-900 focus-within:ring-1 focus-within:ring-gray-900/20 sm:px-6">
							<Search class="h-5 w-5 shrink-0 text-gray-500" />
							<input
								bind:this={searchInput}
								id="site-search-input"
								type="text"
								name="q"
								bind:value={searchQuery}
								placeholder={t('Search for swimwear, styles, or stories...')}
								autocomplete="off"
								class="min-w-0 flex-grow border-0 bg-transparent py-3 text-base caret-gray-900 outline-none selection:bg-gray-900 selection:text-white focus:border-0 focus:outline-none focus:ring-0 focus-visible:border-0 focus-visible:outline-none focus-visible:ring-0 placeholder:text-gray-400 sm:text-lg"
							/>
							<button
								type="submit"
								class="flex shrink-0 items-center gap-2 bg-gray-900 px-4 py-3 text-xs uppercase tracking-[0.16em] text-white transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2 active:bg-black sm:px-6"
							>
								{t('Search')}
								<ArrowRight class="h-4 w-4" />
							</button>
						</div>
						<div class="mt-4 flex flex-wrap items-center justify-between gap-3">
						<p class="text-xs leading-relaxed text-gray-500">
							{t('Try searching: "bikini", "one piece", "white", or "resort"')}
						</p>
						<button type="button" onclick={toggleSearch} class="text-xs uppercase tracking-[0.16em] text-gray-500 underline underline-offset-4 transition-colors hover:text-gray-900">
							{t('Close')}
						</button>
						</div>
					</form>
				</div>
			</div>
		{/if}
	</header>
	{#if searchOpen}
		<button
			type="button"
			aria-label={t('Close search')}
			onclick={toggleSearch}
			class="fixed inset-0 z-40 bg-black/20 backdrop-blur-[2px]"
		></button>
	{/if}

	{#if menuOpen}
		<div class="fixed inset-0 z-40 bg-white pt-16 md:pt-20 overflow-y-auto">
			<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 pb-24">
				{@render languageSwitch('md:hidden mb-8 text-gray-900')}
				<div class="grid grid-cols-1 md:grid-cols-4 gap-12">
					<div>
						<h3 class="text-xs tracking-[0.2em] uppercase mb-6 text-gray-900">{t('Shop')}</h3>
						<ul class="space-y-4">
							<li>
								<a
									href={l('/shop')}
									class="text-lg hover:opacity-70 transition-opacity"
									onclick={() => (menuOpen = false)}
								>
									{t('All Swimwear')}
								</a>
							</li>
							<li>
								<a
									href={l('/offers')}
									class="text-lg hover:opacity-70 transition-opacity"
									onclick={() => (menuOpen = false)}
								>
									{t('Offers')}
								</a>
							</li>
							{#each shopCategories as cat (cat.id)}
								<li>
									<a
										href={l(`/category/${cat.handle}`)}
										class="text-lg hover:opacity-70 transition-opacity"
										onclick={() => (menuOpen = false)}
									>
										{cat.name}
									</a>
								</li>
							{/each}
						</ul>
					</div>

					<div>
						<h3 class="text-xs tracking-[0.2em] uppercase mb-6 text-gray-900">{t('Journal')}</h3>
						<ul class="space-y-4">
							<li>
								<a
									href={l('/journal')}
									class="text-lg hover:opacity-70 transition-opacity"
									onclick={() => (menuOpen = false)}
								>
									{t('All Stories')}
								</a>
							</li>
							{#each latestStories as story (story.id)}
								<li>
									<a
										href={l(`/journal/${story.slug}`)}
										class="text-lg hover:opacity-70 transition-opacity"
										onclick={() => (menuOpen = false)}
									>
										{story.title}
									</a>
								</li>
							{/each}
						</ul>
					</div>

					<div>
						<h3 class="text-xs tracking-[0.2em] uppercase mb-6 text-gray-900">{t('Customer Care')}</h3>
						<ul class="space-y-4">
							<li>
								<a
									href={l('/customer-care')}
									class="text-lg hover:opacity-70 transition-opacity"
									onclick={() => (menuOpen = false)}
								>
									{t('Size Guide')}
								</a>
							</li>
							<li>
								<a
									href={l('/customer-care/shipping')}
									class="text-lg hover:opacity-70 transition-opacity"
									onclick={() => (menuOpen = false)}
								>
									{t('Shipping')}
								</a>
							</li>
							<li>
								<a
									href={l('/customer-care/returns')}
									class="text-lg hover:opacity-70 transition-opacity"
									onclick={() => (menuOpen = false)}
								>
									{t('Returns')}
								</a>
							</li>
							<li>
								<a href={l(contactHref)} class="text-lg hover:opacity-70 transition-opacity" onclick={() => (menuOpen = false)}>{t('Contact Us')}</a>
							</li>
							<li>
								<a href={l('/order-track')} class="text-lg hover:opacity-70 transition-opacity" onclick={() => (menuOpen = false)}>{t('Track Order')}</a>
							</li>
						</ul>
					</div>

					<div>
						<h3 class="text-xs tracking-[0.2em] uppercase mb-6 text-gray-900">{t('Account')}</h3>
						<ul class="space-y-4">
							<li>
								<a
									href={l('/wishlist')}
									class="text-lg hover:opacity-70 transition-opacity"
									onclick={() => (menuOpen = false)}
								>
									{t('My Account')}
								</a>
							</li>
							<li>
								<a
									href={l('/account')}
									class="text-lg hover:opacity-70 transition-opacity"
									onclick={() => (menuOpen = false)}
								>
									{t('Recent Orders')}
								</a>
							</li>
							<li>
								<a
									href={l('/account')}
									class="text-lg hover:opacity-70 transition-opacity"
									onclick={() => (menuOpen = false)}
								>
									{t('Saved for Later')}
								</a>
							</li>
							<li>
								<a
									href={l('/personal-data')}
									class="text-lg hover:opacity-70 transition-opacity"
									onclick={() => (menuOpen = false)}
								>
									{t('Personal data')}
								</a>
							</li>
							<li>
								<a href="?auth=login" class="text-lg hover:opacity-70 transition-opacity" onclick={() => (menuOpen = false)}>{t('Sign In / Register')}</a>
							</li>
						</ul>
					</div>
				</div>

				<div class="mt-16 pt-16 border-t border-gray-200">
					<div class="max-w-2xl">
						<h3 class="text-3xl font-serif mb-4">{t('Discover the Journal')}</h3>
						<p class="text-gray-600 mb-6">
							{t('Stories of slow summer, craftsmanship, and the philosophy behind timeless design.')}
						</p>
						<a
							href={l('/journal')}
							class="inline-block border-2 border-gray-900 px-8 py-3 text-sm tracking-[0.2em] uppercase hover:bg-gray-900 hover:text-white transition-all"
							onclick={() => (menuOpen = false)}
						>
							{t('Read Now')}
						</a>
					</div>
				</div>
			</div>
		</div>
	{/if}

	<main class={isHomePage ? '' : 'pt-20'}>
		{@render children()}
	</main>

	<footer class="mt-auto border-t border-gray-200 bg-stone-50">
		<div class="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 md:gap-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8 lg:py-16">
			<div class="max-w-sm">
				<a href={l('/')} class="inline-block" aria-label={site.name}>
					<Logo variant="normal" width={200} />
				</a>
				<p class="mt-5 max-w-xs text-sm leading-6 text-gray-600">{localized(site.shopIntro)}</p>
				<div class="mt-5 space-y-2 text-sm text-gray-600">
					{#if site.contactEmail}
						<a href={`mailto:${site.contactEmail}`} class="block transition-colors hover:text-gray-900">{site.contactEmail}</a>
					{/if}
					{#if site.phone}
						<a href={`tel:${site.phone.replace(/\s+/g, '')}`} class="block transition-colors hover:text-gray-900">{site.phone}</a>
					{/if}
					{#if localized(site.address)}<p>{localized(site.address)}</p>{/if}
				</div>
				<div class="mt-6">
					<p class="mb-3 text-[11px] uppercase tracking-[0.22em] text-gray-500">{t('Follow Us')}</p>
					<div class="flex items-center gap-4">
						{#each socialNetworks as [network, url] (network)}
							{#if url}
								<a href={url} target="_blank" rel="noopener noreferrer" aria-label={networkLabel(network)} class="text-gray-600 transition-colors hover:text-gray-950">
									<SocialIcon name={network} class="h-5 w-5" />
								</a>
							{:else}
								<span class="text-gray-300" title={networkLabel(network)} aria-hidden="true">
									<SocialIcon name={network} class="h-5 w-5" />
								</span>
							{/if}
						{/each}
					</div>
					{#if site.instagramHandle}<p class="mt-2 text-xs text-gray-500">{site.instagramHandle}</p>{/if}
				</div>
			</div>

			<nav aria-label={t('Shop')}>
				<h2 class="mb-5 text-[11px] uppercase tracking-[0.22em] text-gray-500">{t('Shop')}</h2>
				<ul class="space-y-3 text-sm text-gray-700">
					<li><a href={l('/shop')} class="transition-colors hover:text-gray-950">{t('All Swimwear')}</a></li>
					<li><a href={l('/offers')} class="transition-colors hover:text-gray-950">{t('Offers')}</a></li>
					{#each shopCategories as cat (cat.id)}
						<li><a href={l(`/category/${cat.handle}`)} class="transition-colors hover:text-gray-950">{cat.name}</a></li>
					{/each}
				</ul>
			</nav>

			<nav aria-label={t('Customer Care')}>
				<h2 class="mb-5 text-[11px] uppercase tracking-[0.22em] text-gray-500">{t('Customer Care')}</h2>
				<ul class="space-y-3 text-sm text-gray-700">
					<li><a href={l('/customer-care')} class="transition-colors hover:text-gray-950">{t('Size Guide')}</a></li>
					<li><a href={l('/customer-care/shipping')} class="transition-colors hover:text-gray-950">{t('Shipping')}</a></li>
					<li><a href={l('/customer-care/returns')} class="transition-colors hover:text-gray-950">{t('Returns & Exchanges')}</a></li>
					<li><a href={l('/contact')} class="transition-colors hover:text-gray-950">{t('Contact Us')}</a></li>
					<li><a href={l('/order-track')} class="transition-colors hover:text-gray-950">{t('Track Order')}</a></li>
				</ul>
			</nav>

			<nav aria-label={t('Explore')}>
				<h2 class="mb-5 text-[11px] uppercase tracking-[0.22em] text-gray-500">{t('Explore')}</h2>
				<ul class="space-y-3 text-sm text-gray-700">
					<li><a href={l('/journal')} class="transition-colors hover:text-gray-950">{t('Journal')}</a></li>
					{#each latestStories as story (story.id)}
						<li><a href={l(`/journal/${story.slug}`)} class="transition-colors hover:text-gray-950">{story.title}</a></li>
					{/each}
					<li class="pt-2"><a href={l('/account')} class="transition-colors hover:text-gray-950">{t('My Account')}</a></li>
					<li><a href={l('/wishlist')} class="transition-colors hover:text-gray-950">{t('Wishlist')}</a></li>
					<li><a href={l('/personal-data')} class="transition-colors hover:text-gray-950">{t('Personal data')}</a></li>
				</ul>
			</nav>
		</div>

		<div class="border-t border-gray-200">
			<div class="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-6 text-xs text-gray-500 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
				<p>{t('© {year} {name}. All rights reserved.', { year: new Date().getFullYear(), name: site.name.toUpperCase() })}</p>
				<ul class="flex flex-wrap gap-x-5 gap-y-2 text-gray-600">
					<li><a href={l('/terms')} class="transition-colors hover:text-gray-950">{t('Terms of Service')}</a></li>
					<li><a href={l('/privacy')} class="transition-colors hover:text-gray-950">{t('Privacy Policy')}</a></li>
					<li><a href={l('/cookies')} class="transition-colors hover:text-gray-950">{t('Cookie Policy')}</a></li>
				</ul>
			</div>
		</div>
	</footer>

	<CookieConsent />
</div>

<!-- Opens on ?auth=login|register|forgot|reset. Mount once, here. -->
{#if !building}
	<Auth.Dialog />
{/if}
</MetaProvider>
