<script lang="ts">
	import { t, l } from '#lib/i18n/index.js'
	import LegalPage from '#lib/components/LegalPage.svelte'
	import { Metadata } from '#lib/components/ui/seo/index.js'
</script>

<Metadata config={{ title: t('Withdrawal Information') }} />

<LegalPage title={t('Withdrawal Information')}>
	<section>
		<h2>{t('Your withdrawal rights')}</h2>
		<p>{t('Any right to withdraw from a purchase depends on the applicable consumer law and the circumstances of the order. Eligibility, deadlines and exceptions can vary, so this page does not replace the terms that apply to your purchase.')}</p>
		<p>{t('For help with an order or to ask about withdrawal, contact us with your order number and the items concerned. We will explain the next steps that apply to your order.')}</p>
	</section>

	<section>
		<h2>{t('Returns and support')}</h2>
		<p>{t('For return-request instructions, visit our returns page. For other questions, contact our customer-care team.')}</p>
		<div class="flex flex-wrap gap-5">
			<a href={l('/customer-care/returns')} class="underline underline-offset-4">{t('Returns')}</a>
			<a href={l('/contact')} class="underline underline-offset-4">{t('Contact Us')}</a>
		</div>
	</section>
</LegalPage>
