<script lang="ts">
	import { t, l } from '#lib/i18n/index.js'
	import LegalPage from '#lib/components/LegalPage.svelte'
</script>

<LegalPage title={t('Privacy Policy')}>
	<section>
		<h2>{t('Information we handle')}</h2>
		<p>{t('Depending on how you use the store, we handle contact and account details, delivery and billing addresses, order and return information, and messages you send to customer support. When you verify a guest order, we also process the order details needed to provide access to that order.')}</p>
	</section>

	<section>
		<h2>{t('Why we use information')}</h2>
		<p>{t('We use information to take and fulfil orders, arrange payment and delivery, provide account and guest-order features, respond to support requests, prevent misuse, and meet applicable legal obligations. We use cookie and session data to keep essential store features working.')}</p>
	</section>

	<section>
		<h2>{t('Service providers')}</h2>
		<p>{t('Information is shared only as needed with the service providers that operate the storefront and support payment, order fulfilment, delivery, communications and hosting. Those providers receive the information needed for their role and handle it under their own applicable privacy and security obligations.')}</p>
	</section>

	<section>
		<h2>{t('Retention and security')}</h2>
		<p>{t('We keep personal information for as long as needed to provide the requested service, manage orders and support, and meet legal obligations. We use appropriate technical and organisational safeguards, while recognising that no internet transmission or storage method can be guaranteed completely secure.')}</p>
	</section>

	<section>
		<h2>{t('Your privacy choices')}</h2>
		<p>{t('Depending on the law that applies, you may be able to request access to, correction of, or deletion of your personal information, or ask us to restrict or stop certain processing. You can use the Personal Data page for available account and verified-guest requests, or contact us with a privacy question.')}</p>
		<p><a href={l('/personal-data')}>{t('Go to Personal Data')}</a></p>
	</section>

	<section>
		<h2>{t('Cookies and updates')}</h2>
		<p>{t('The store uses cookies and browser storage for essential functions such as your language choice, cart, sign-in or verified guest session, and cookie preference. See the Cookie Policy for the current list and purposes. We may update this notice when our practices change.')}</p>
		<p><a href={l('/cookies')}>{t('Read the Cookie Policy')}</a></p>
	</section>
</LegalPage>
