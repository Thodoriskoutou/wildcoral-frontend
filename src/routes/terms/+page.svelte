<script lang="ts">
	import { t, l } from '#lib/i18n/index.js'
	import LegalPage from '#lib/components/LegalPage.svelte'
</script>

<LegalPage title={t('Terms of Service')}>
	<section>
		<h2>{t('Using the Wild Coral store')}</h2>
		<p>{t('These terms apply when you browse this website or place an order through the Wild Coral storefront. By using the site, you agree to use it lawfully and provide accurate information when making a purchase or creating an account.')}</p>
	</section>

	<section>
		<h2>{t('Products, availability and prices')}</h2>
		<p>{t('We take care to present product descriptions, images, options, prices and availability as accurately as we can. Product availability may change, and an item in your cart is not reserved until your order is accepted. The final price, currency, taxes and delivery charges are shown before you place your order.')}</p>
	</section>

	<section>
		<h2>{t('Orders and payment')}</h2>
		<p>{t('Submitting an order is a request to purchase the selected items. The order is accepted when we send an order confirmation. Payment methods available for your order are shown during checkout. If we cannot fulfil an order, we will contact you and arrange any necessary cancellation or refund.')}</p>
	</section>

	<section>
		<h2>{t('Delivery, returns and consumer rights')}</h2>
		<p>{t('Delivery methods, estimated times and charges are shown at checkout. Return eligibility, time limits and any return-shipping charges are determined by the applicable return terms and the information shown for your order. Nothing in these terms limits consumer rights that cannot be excluded by law.')}</p>
		<p><a href={l('/customer-care/shipping')}>{t('Read shipping information')}</a> · <a href={l('/customer-care/returns')}>{t('Read return information')}</a></p>
	</section>

	<section>
		<h2>{t('Accounts and website use')}</h2>
		<p>{t('Keep your account credentials confidential and tell us promptly if you suspect unauthorised use. Do not misuse the website, interfere with its operation, or attempt to access accounts or systems that are not yours.')}</p>
	</section>

	<section>
		<h2>{t('Changes and contact')}</h2>
		<p>{t('We may update these terms when the store or its services change. The version published on this page applies from its stated update date. For questions about an order or these terms, use our contact page.')}</p>
	</section>
</LegalPage>
