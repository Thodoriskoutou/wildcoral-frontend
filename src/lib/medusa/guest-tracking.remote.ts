import { command, form, getRequestEvent } from '$app/server'
import * as v from 'valibot'
import { getMedusaContext } from 'sveltekit-medusa-sdk/server'
import { storeFetch } from './store-fetch.server.js'
import { GUEST_ORDER_SESSION_COOKIE } from '#lib/server/guest-order-tracking.js'

const email = v.pipe(v.string(), v.trim(), v.nonEmpty('Please enter your email.'), v.email('That email address doesn’t look right.'))
const orderNumber = v.pipe(v.string(), v.trim(), v.nonEmpty('Please enter your order number.'), v.maxLength(40, 'That order number is too long.'))
const trackingDetails = v.object({ email, orderNumber })
const verification = v.object({
	email,
	orderNumber,
	code: v.pipe(v.string(), v.trim(), v.regex(/^\d{6}$/, 'Enter the six-digit code from your email.'))
})

type BackendError = { status?: number; body?: { status?: number; code?: string }; message?: string }

function backendError(error: unknown) {
	const backendError = error as BackendError
	return {
		status: backendError?.status ?? backendError?.body?.status,
		code: backendError?.body?.code
	}
}

export type StartTrackingResult =
	| { ok: true; email: string; orderNumber: string }
	| { ok: false; code: 'email_has_no_orders' | 'order_not_owned' | 'rate_limited' | 'send_failed' }

/** Ask Medusa to send an order-verification code without revealing whether the order exists. */
export const startGuestOrderTracking = form(trackingDetails, async (data): Promise<StartTrackingResult> => {
	const ctx = getMedusaContext()
	try {
		await storeFetch(ctx, '/store/guest-access/otp', {
			method: 'POST',
			body: {
				email: data.email.trim().toLowerCase(),
				order_number: data.orderNumber.trim().replace(/^#/, '')
			}
		})
		return {
			ok: true,
			email: data.email.trim().toLowerCase(),
			orderNumber: data.orderNumber.trim().replace(/^#/, '')
		}
	} catch (error) {
		const { status, code } = backendError(error)
		if (code === 'email_has_no_orders' || code === 'order_not_owned') return { ok: false, code }
		return { ok: false, code: status === 429 ? 'rate_limited' : 'send_failed' }
	}
})

export type VerifyTrackingResult = { ok: true } | { ok: false; code: 'invalid_or_expired' }

export const verifyGuestOrderTracking = form(verification, async (data): Promise<VerifyTrackingResult> => {
	const ctx = getMedusaContext()
	let session: { session_token: string; order_id: string; expires_at: string }
	try {
		session = await storeFetch<{ session_token: string; order_id: string; expires_at: string }>(ctx, '/store/guest-access/verify', {
			method: 'POST',
			body: {
				email: data.email.trim().toLowerCase(),
				order_number: data.orderNumber.trim().replace(/^#/, ''),
				code: data.code
			}
		})
	} catch (error) {
		const { status } = backendError(error)
		if (status === 400 || status === 401) return { ok: false, code: 'invalid_or_expired' }
		throw error
	}

	const expiresAt = new Date(session.expires_at)
	if (!session.session_token || !session.order_id || Number.isNaN(expiresAt.getTime())) {
		throw new Error('The guest verification response was incomplete.')
	}

	const event = getRequestEvent()
	event.cookies.set(GUEST_ORDER_SESSION_COOKIE, session.session_token, {
		path: '/',
		expires: expiresAt,
		httpOnly: true,
		sameSite: 'lax',
		secure: event.url.protocol === 'https:'
	})
	return { ok: true }
})

export const endGuestOrderTracking = command(async () => {
	const event = getRequestEvent()
	const token = event.cookies.get(GUEST_ORDER_SESSION_COOKIE)
	if (token) {
		try {
			await storeFetch(getMedusaContext(), '/store/guest-access/session', {
				method: 'DELETE',
				headers: { 'x-guest-session': token },
				omitAuthorization: true
			})
		} catch (error) {
			const { status } = backendError(error)
			if (status !== 400 && status !== 401) throw error
		}
		event.cookies.delete(GUEST_ORDER_SESSION_COOKIE, { path: '/' })
	}
	return { ok: true }
})
