import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
import { localizePath } from '#lib/i18n/index.js'
import { toOrderView, type RawOrder } from '#lib/medusa/order-tracking.js'
import { getGuestAccessHeaders, getGuestAccessSession } from '#lib/medusa/guest-access.server.js'
import { storeFetch } from '#lib/medusa/store-fetch.server.js'

const FIELDS = '+email,+payment_status,+fulfillment_status,+item_subtotal,+shipping_total,+discount_total,+tax_total,*items,*shipping_address,*shipping_methods,*fulfillments'

/** Signed-in customers keep using their existing account order history. */
export const load: PageServerLoad = async ({ locals }) => {
	try {
		await locals.medusa.client.store.customer.retrieve({}, locals.medusa.headers())
		redirect(303, `${localizePath('/account', locals.locale)}#orders`)
	} catch (error) {
		if ((error as { status?: number }).status !== 401) throw error
	}

	try {
		const guest = await getGuestAccessSession()
		if (!guest) return { order: null }
		const { order } = await storeFetch<{ order: RawOrder }>(
			locals.medusa,
			`/store/orders/${encodeURIComponent(guest.orderId)}`,
			{
				query: { fields: FIELDS },
				headers: getGuestAccessHeaders(),
				omitAuthorization: true
			}
		)
		return { order: toOrderView(order) }
	} catch {
		// A deleted or invalid order must not be shown.
		return { order: null }
	}
}
