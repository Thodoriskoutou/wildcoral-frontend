<script lang="ts">
	import { t, l, localized } from '#lib/i18n/index.js'
	import LegalPage from '#lib/components/LegalPage.svelte'
	import { Metadata } from '#lib/components/ui/seo/index.js'
	import { site } from '#lib/site.js'

	const companyDetails = $derived([
		{ label: t('Legal name'), value: site.companyProfile.legalName },
		{ label: t('Company registration number'), value: site.companyProfile.registrationNumber },
		{ label: t('VAT number'), value: site.companyProfile.vatNumber },
		{ label: t('Registered address'), value: localized(site.companyProfile.registeredAddress) || localized(site.address) }
	].filter((detail) => detail.value))
	const contactDetails = $derived([
		{ label: t('Store name'), value: site.name },
		{ label: t('Email'), value: site.contactEmail },
		{ label: t('Phone'), value: site.phone }
	].filter((detail) => detail.value))
</script>

<Metadata config={{ title: t('Company Profile') }} />

<LegalPage title={t('Company Profile')}>
	<section>
		<h2>{t('Business details')}</h2>
		{#if companyDetails.length}
			<dl class="space-y-4">
				{#each companyDetails as detail (detail.label)}
					<div>
						<dt class="text-xs uppercase tracking-wider text-gray-500">{detail.label}</dt>
						<dd class="mt-1 text-gray-800">{detail.value}</dd>
					</div>
				{/each}
			</dl>
		{:else}
			<p>{t('Company registration details have not been configured yet. Please contact us if you need this information.')}</p>
		{/if}
	</section>

	<section>
		<h2>{t('Contact')}</h2>
		<p>{t('For questions about the business or an order, please contact our team.')}</p>
		{#if contactDetails.length}
			<dl class="mt-5 space-y-4">
				{#each contactDetails as detail (detail.label)}
					<div>
						<dt class="text-xs uppercase tracking-wider text-gray-500">{detail.label}</dt>
						<dd class="mt-1 text-gray-800">{detail.value}</dd>
					</div>
				{/each}
			</dl>
		{/if}
		<a href={l('/contact')} class="underline underline-offset-4">{t('Contact Us')}</a>
	</section>
</LegalPage>
