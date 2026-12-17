<script lang="ts">
	import { t, l } from '#lib/i18n/index.js'
	import LegalPage from '#lib/components/LegalPage.svelte'
	import { Metadata } from '#lib/components/ui/seo/index.js'
</script>

<Metadata config={{ title: t('Payment Methods') }} />

<LegalPage title={t('Payment Methods')}>
	<section>
		<h2>{t('Available payment methods')}</h2>
		<p>{t('Payment methods depend on your delivery destination and the providers enabled for that region. The available options are shown securely during checkout after you enter your delivery details.')}</p>
		<p>{t('Card payments are processed by the payment provider shown at checkout. Your full card details are handled by that provider and are not stored by this storefront.')}</p>
	</section>

	<section>
		<h2>{t('Payment questions')}</h2>
		<p>{t('If you have a question about a payment or a completed order, contact us with your order number.')}</p>
		<a href={l('/contact')} class="underline underline-offset-4">{t('Contact Us')}</a>
	</section>
</LegalPage>
