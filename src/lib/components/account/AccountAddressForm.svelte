<script lang="ts">
	import type { StoreCustomerAddress } from '@medusajs/types'
	import { saveAddress } from 'sveltekit-medusa-sdk/address'
	import { t } from '#lib/i18n/index.js'

	let { address = null, onSaved, onCancel }: {
		address?: StoreCustomerAddress | null
		onSaved: () => void | Promise<void>
		onCancel: () => void
	} = $props()

	let saving = $state(false)
	let error = $state('')

	type SubmitOptions = { submit: () => Promise<boolean> }
	const enhanced = saveAddress.enhance(async ({ submit }: SubmitOptions) => {
		if (saving) return
		saving = true
		error = ''
		try {
			await submit()
			if (saveAddress.result?.ok) await onSaved()
			else error = t('Could not save this address. Please try again.')
		} catch {
			error = t('Could not save this address. Please try again.')
		} finally {
			saving = false
		}
	})
</script>

<form {...enhanced} class="mt-6 space-y-4 border-t border-gray-200 pt-6">
	{#if address?.id}<input type="hidden" name="id" value={address.id} />{/if}
	<div class="grid gap-4 sm:grid-cols-2">
		<label class="block text-xs uppercase tracking-[0.15em]">
			{t('First Name')}
			<input name="first_name" required autocomplete="given-name" value={address?.first_name ?? ''} class="mt-2 w-full border border-gray-300 p-3 text-sm" />
		</label>
		<label class="block text-xs uppercase tracking-[0.15em]">
			{t('Last Name')}
			<input name="last_name" required autocomplete="family-name" value={address?.last_name ?? ''} class="mt-2 w-full border border-gray-300 p-3 text-sm" />
		</label>
	</div>
	<label class="block text-xs uppercase tracking-[0.15em]">
		{t('Company (optional)')}
		<input name="company" autocomplete="organization" value={address?.company ?? ''} class="mt-2 w-full border border-gray-300 p-3 text-sm" />
	</label>
	<label class="block text-xs uppercase tracking-[0.15em]">
		{t('Address')}
		<input name="address_1" required autocomplete="address-line1" value={address?.address_1 ?? ''} class="mt-2 w-full border border-gray-300 p-3 text-sm" />
	</label>
	<label class="block text-xs uppercase tracking-[0.15em]">
		{t('Apartment, suite, etc. (optional)')}
		<input name="address_2" autocomplete="address-line2" value={address?.address_2 ?? ''} class="mt-2 w-full border border-gray-300 p-3 text-sm" />
	</label>
	<div class="grid gap-4 sm:grid-cols-2">
		<label class="block text-xs uppercase tracking-[0.15em]">
			{t('City')}
			<input name="city" required autocomplete="address-level2" value={address?.city ?? ''} class="mt-2 w-full border border-gray-300 p-3 text-sm" />
		</label>
		<label class="block text-xs uppercase tracking-[0.15em]">
			{t('State / Province')}
			<input name="province" autocomplete="address-level1" value={address?.province ?? ''} class="mt-2 w-full border border-gray-300 p-3 text-sm" />
		</label>
	</div>
	<div class="grid gap-4 sm:grid-cols-2">
		<label class="block text-xs uppercase tracking-[0.15em]">
			{t('Postal code')}
			<input name="postal_code" required autocomplete="postal-code" value={address?.postal_code ?? ''} class="mt-2 w-full border border-gray-300 p-3 text-sm" />
		</label>
		<label class="block text-xs uppercase tracking-[0.15em]">
			{t('Country code (e.g. GR)')}
			<input
				name="country_code"
				required
				maxlength={2}
				pattern="[a-zA-Z]{2}"
				autocomplete="country"
				value={address?.country_code ?? ''}
				oninput={(event) => (event.currentTarget.value = event.currentTarget.value.toLowerCase())}
				class="mt-2 w-full border border-gray-300 p-3 text-sm uppercase"
			/>
		</label>
	</div>
	<label class="block text-xs uppercase tracking-[0.15em]">
		{t('Phone')}
		<input name="phone" type="tel" autocomplete="tel" value={address?.phone ?? ''} class="mt-2 w-full border border-gray-300 p-3 text-sm" />
	</label>
	{#if error}<p role="alert" class="text-sm text-red-700">{error}</p>{/if}
	<div class="flex gap-4">
		<button type="submit" disabled={saving} class="bg-gray-900 px-6 py-3 text-sm uppercase tracking-[0.15em] text-white disabled:opacity-50">
			{saving ? t('Saving…') : t('Save address')}
		</button>
		<button type="button" onclick={onCancel} class="text-sm underline">{t('Cancel')}</button>
	</div>
</form>
