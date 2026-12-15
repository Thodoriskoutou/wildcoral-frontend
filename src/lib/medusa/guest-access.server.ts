import { getRequestEvent } from '$app/server';
import { getMedusaContext } from 'sveltekit-medusa-sdk/server';
import { GUEST_ORDER_SESSION_COOKIE } from '#lib/server/guest-order-tracking.js';
import { storeFetch } from './store-fetch.server.js';

export type GuestAccessSession = { email: string; orderId: string };

export function getGuestAccessHeaders(): Record<string, string> {
	const token = getRequestEvent().cookies.get(GUEST_ORDER_SESSION_COOKIE);
	return token ? { 'x-guest-session': token } : {};
}

export async function getGuestAccessSession(): Promise<GuestAccessSession | null> {
	const event = getRequestEvent();
	const token = event.cookies.get(GUEST_ORDER_SESSION_COOKIE);
	if (!token) return null;

	const ctx = getMedusaContext();
	try {
		const response = await storeFetch<{ email: string; order: { id: string } }>(
			ctx,
			'/store/guest-access/session',
			{ headers: { 'x-guest-session': token }, omitAuthorization: true }
		);
		if (!response.email || !response.order?.id) {
			throw new Error('The guest session response was incomplete.');
		}
		return { email: response.email, orderId: response.order.id };
	} catch (error) {
		const status = (error as { status?: number })?.status;
		if (status !== 400 && status !== 401) throw error;
		event.cookies.delete(GUEST_ORDER_SESSION_COOKIE, { path: '/' });
		return null;
	}
}
