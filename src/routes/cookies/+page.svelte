<script lang="ts">
	import { t } from '#lib/i18n/index.js'
	import LegalPage from '#lib/components/LegalPage.svelte'

	const cookies = $derived([
		{ name: 'locale', purpose: t('Remembers the language you selected.'), duration: t('Up to one year') },
		{ name: 'cartid', purpose: t('Keeps the current shopping cart available between visits.'), duration: t('Up to 400 days') },
		{ name: 'sid', purpose: t('Maintains your signed-in customer session.'), duration: t('Set by the backend session') },
		{ name: 'guest_order_tracking', purpose: t('Keeps access to an order after guest email verification.'), duration: t('Until the backend session expires') },
		{ name: 'wc_pending_customer', purpose: t('Temporarily retains sign-up details while email verification is completed.'), duration: t('Up to one day') },
		{ name: 'aid', purpose: t('A first-party anonymous identifier created by the storefront SDK.'), duration: t('Up to one year') },
		{ name: 'cookie-consent (local storage)', purpose: t('Remembers your cookie-banner choice in this browser.'), duration: t('Until cleared from browser storage') },
		{ name: 'wildcoral-search-history-consent (local storage)', purpose: t('Records whether you allow optional storage of recent searches.'), duration: t('Until changed or cleared from browser storage') },
		{ name: 'wildcoral-recent-searches (local storage)', purpose: t('Stores up to five recent search terms, only when you enable this preference.'), duration: t('Until cleared from browser storage or consent is withdrawn') }
	])

	function openCookieSettings() {
		window.dispatchEvent(new Event('wildcoral:cookie-settings'))
	}
</script>

<LegalPage title={t('Cookie Policy')}>
	<section>
		<h2>{t('How this store uses cookies')}</h2>
		<p>{t('Cookies and similar browser storage help the storefront remember your language, cart, account or verified guest session, and cookie-banner choice. If you choose to enable it, the storefront also stores recent search terms on this device. Analytics and advertising storage are not configured. The table below lists the cookies and browser storage used by the storefront, including an anonymous identifier created by the storefront SDK.')}</p>
	</section>

	<section>
		<h2>{t('Cookies and browser storage used by the store')}</h2>
		<div class="overflow-x-auto">
			<table class="w-full min-w-[36rem] border-collapse text-left text-sm">
				<thead>
					<tr class="border-b border-gray-300 text-xs uppercase tracking-wider text-gray-500">
						<th scope="col" class="py-3 pr-4">{t('Name')}</th>
						<th scope="col" class="py-3 pr-4">{t('Purpose')}</th>
						<th scope="col" class="py-3">{t('Typical duration')}</th>
					</tr>
				</thead>
				<tbody>
					{#each cookies as cookie (cookie.name)}
						<tr class="border-b border-gray-200 align-top">
							<th scope="row" class="py-3 pr-4 font-mono text-xs font-medium text-gray-900">{cookie.name}</th>
							<td class="py-3 pr-4">{cookie.purpose}</td>
							<td class="py-3">{cookie.duration}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section>
		<h2>{t('Managing cookies')}</h2>
		<p>{t('You can clear or block cookies and browser storage in your browser settings. Some store features, including keeping a cart or signed-in session, may not work correctly if their essential storage is blocked.')}</p>
		<button
			type="button"
			onclick={openCookieSettings}
			class="mt-4 border border-gray-900 px-5 py-3 text-xs uppercase tracking-[0.16em] transition-colors hover:bg-gray-900 hover:text-white"
		>
			{t('Open cookie settings')}
		</button>
	</section>
</LegalPage>
