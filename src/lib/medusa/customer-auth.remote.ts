import { command, form, getRequestEvent } from '$app/server'
import Medusa from 'medusa-js-sdk'
import * as v from 'valibot'
import { MEDUSA_BACKEND_URL, MEDUSA_PUBLISHABLE_KEY } from '$app/env/private'
import { getMedusaContext } from 'sveltekit-medusa-sdk/server'

const SESSION_COOKIE = 'sid'
const BACKEND_SESSION_COOKIE = 'connect.sid'
const CART_COOKIE = 'cartid'
const PENDING_CUSTOMER_COOKIE = 'wc_pending_customer'
const DAY = 60 * 60 * 24

const email = v.pipe(v.string(), v.trim(), v.nonEmpty(), v.email())
const password = v.pipe(v.string(), v.nonEmpty())
const credentials = v.object({ email, password })

type AuthResult = { ok: boolean; code?: string; email?: string }
type PendingCustomer = { email: string; first_name?: string; last_name?: string; phone?: string }

function createAuthClient() {
	return new Medusa({
		baseUrl: MEDUSA_BACKEND_URL,
		publishableKey: MEDUSA_PUBLISHABLE_KEY,
		auth: { type: 'jwt' }
	})
}

function errorStatus(error: unknown) {
	return (error as { status?: number })?.status
}

function setPendingCustomer(customer: PendingCustomer) {
	const event = getRequestEvent()
	event.cookies.set(PENDING_CUSTOMER_COOKIE, JSON.stringify(customer), {
		path: '/',
		maxAge: DAY,
		httpOnly: true,
		sameSite: 'lax',
		secure: event.url.protocol === 'https:'
	})
}

function getPendingCustomer(): PendingCustomer | null {
	const value = getRequestEvent().cookies.get(PENDING_CUSTOMER_COOKIE)
	if (!value) return null
	try {
		return JSON.parse(value) as PendingCustomer
	} catch {
		return null
	}
}

function removePendingCustomer() {
	getRequestEvent().cookies.delete(PENDING_CUSTOMER_COOKIE, { path: '/' })
}

async function establishSession(token: string) {
	const event = getRequestEvent()
	const response = await fetch(`${MEDUSA_BACKEND_URL.replace(/\/$/, '')}/auth/session`, {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
			'x-publishable-api-key': MEDUSA_PUBLISHABLE_KEY,
			authorization: `Bearer ${token}`
		}
	})
	if (!response.ok) return false

	const headers = response.headers as Headers & { getSetCookie?: () => string[] }
	const setCookies = headers.getSetCookie?.() ?? []
	const combinedCookie = response.headers.get('set-cookie') ?? ''
	const sessionCookie =
		setCookies.find((value) => value.startsWith(`${BACKEND_SESSION_COOKIE}=`)) ??
		combinedCookie.split(/,(?=\s*connect\.sid=)/).find((value) => value.trimStart().startsWith(`${BACKEND_SESSION_COOKIE}=`))
	const cookiePair = sessionCookie?.trim().split(';', 1)[0]
	if (!cookiePair) return false
	const sessionValue = cookiePair.slice(BACKEND_SESSION_COOKIE.length + 1)
	if (!sessionValue) return false

	const expires = sessionCookie?.match(/;\s*Expires=([^;]+)/i)?.[1]
	const maxAge = expires ? Math.floor((Date.parse(expires) - Date.now()) / 1000) : undefined
	if (maxAge !== undefined && maxAge <= 0) return false
	event.cookies.set(SESSION_COOKIE, sessionValue, {
		path: '/',
		httpOnly: true,
		secure: event.url.protocol === 'https:',
		sameSite: 'strict',
		...(maxAge && maxAge > 0 ? { maxAge } : {})
	})

	const cartId = event.cookies.get(CART_COOKIE)
	if (cartId) {
		try {
			await getMedusaContext().client.store.cart.transferCart(cartId, {}, {
				Cookie: `${BACKEND_SESSION_COOKIE}=${sessionValue}`
			})
		} catch (error) {
			console.error('Could not transfer the guest cart after sign-in.', error)
		}
	}

	return true
}

async function completeLogin(emailAddress: string, passwordValue: string): Promise<AuthResult> {
	const client = createAuthClient()
	let result: Awaited<ReturnType<typeof client.auth.login>>
	try {
		result = await client.auth.login('customer', 'emailpass', {
			email: emailAddress,
			password: passwordValue
		})
	} catch (error) {
		const status = errorStatus(error)
		return { ok: false, code: status === 429 ? 'rate_limited' : status === 401 ? 'invalid_credentials' : 'unknown' }
	}

	if (typeof result === 'object' && 'verification_required' in result && result.verification_required) {
		try {
			await client.auth.verification.request(
				{ entity_id: emailAddress, entity_type: 'email' },
				{ authorization: `Bearer ${result.token}` }
			)
		} catch (error) {
			console.error('Could not send the customer verification email.', error)
		}
		return { ok: false, code: 'verification_required', email: emailAddress }
	}
	if (typeof result !== 'string') return { ok: false, code: 'unsupported' }

	let token = result
	const customerExists = await client.store.customer
		.retrieve({}, { authorization: `Bearer ${token}` })
		.then(() => true)
		.catch((error: unknown) => {
			if (errorStatus(error) === 401 || errorStatus(error) === 404) return false
			throw error
		})

	if (!customerExists) {
		const pendingCustomer = getPendingCustomer()
		const pending = pendingCustomer?.email.toLowerCase() === emailAddress.toLowerCase() ? pendingCustomer : null
		if (pendingCustomer && !pending) removePendingCustomer()
		try {
			await client.store.customer.create(
				{
					email: emailAddress,
					first_name: pending?.first_name,
					last_name: pending?.last_name,
					phone: pending?.phone
				},
				{},
				{ authorization: `Bearer ${token}` }
			)
			const loginResult = await client.auth.login('customer', 'emailpass', {
				email: emailAddress,
				password: passwordValue
			})
			if (typeof loginResult !== 'string') return { ok: false, code: 'unsupported' }
			token = loginResult
		} catch {
			return { ok: false, code: 'unknown' }
		}
	}

	if (!(await establishSession(token))) return { ok: false, code: 'unknown' }
	removePendingCustomer()
	return { ok: true }
}

export const loginCustomer = form(credentials, async ({ email: emailAddress, password: passwordValue }) =>
	completeLogin(emailAddress, passwordValue)
)

const registration = v.object({
	email,
	password,
	first_name: v.optional(v.pipe(v.string(), v.trim()), ''),
	last_name: v.optional(v.pipe(v.string(), v.trim()), ''),
	phone: v.optional(v.pipe(v.string(), v.trim()), '')
})

export const registerCustomer = form(
	registration,
	async ({ email: emailAddress, password: passwordValue, first_name, last_name, phone }): Promise<AuthResult> => {
		const client = createAuthClient()
		try {
			const result = await client.auth.register('customer', 'emailpass', {
				email: emailAddress,
				password: passwordValue
			})
			if (typeof result !== 'string') return { ok: false, code: 'unsupported' }
		} catch (error) {
			const message = String((error as { message?: string })?.message ?? '')
			const status = errorStatus(error)
			return { ok: false, code: status === 401 || status === 409 || /exist/i.test(message) ? 'email_exists' : 'unknown' }
		}

		setPendingCustomer({ email: emailAddress, first_name, last_name, phone })
		return completeLogin(emailAddress, passwordValue)
	}
)

export const resetCustomerPassword = form(
	v.object({
		password: v.pipe(v.string(), v.nonEmpty()),
		confirm: v.optional(v.string(), ''),
		token: v.pipe(v.string(), v.nonEmpty())
	}),
	async ({ password: passwordValue, confirm, token }): Promise<AuthResult> => {
		if (passwordValue.length < 8) return { ok: false, code: 'password_too_short' }
		if (confirm && confirm !== passwordValue) return { ok: false, code: 'password_mismatch' }
		try {
			await createAuthClient().auth.updateProvider('customer', 'emailpass', { password: passwordValue }, token)
			return { ok: true }
		} catch (error) {
			const status = errorStatus(error)
			return { ok: false, code: status === 400 || status === 401 || status === 403 ? 'invalid_token' : 'unknown' }
		}
	}
)

export const confirmCustomerEmail = command(v.object({ token: v.pipe(v.string(), v.nonEmpty()) }), async ({ token }) => {
	try {
		await getMedusaContext().client.auth.verification.confirm({ code: token })
		return { ok: true }
	} catch {
		return { ok: false }
	}
})
