import { command, query } from '$app/server';
import * as v from 'valibot';
import { getMedusaContext } from 'sveltekit-medusa-sdk/server';
import { storeFetch } from './store-fetch.server.js';
import { getGuestAccessHeaders, getGuestAccessSession } from './guest-access.server.js';

export type DataRequest = {
	id: string;
	type: 'export' | 'deletion';
	status: 'pending' | 'processing' | 'completed' | 'rejected' | 'failed';
	created_at: string;
};

export type DataRequester = { type: 'customer' | 'guest'; email: string };
type DataAccess = { requester: DataRequester | null; requests: DataRequest[] };

async function getRequester(): Promise<DataRequester | null> {
	const ctx = getMedusaContext();
	try {
		const { customer } = await ctx.client.store.customer.retrieve({}, ctx.headers());
		if (customer?.email) return { type: 'customer', email: customer.email };
	} catch (error) {
		if ((error as { status?: number })?.status !== 401) throw error;
	}

	const guest = await getGuestAccessSession();
	return guest ? { type: 'guest', email: guest.email } : null;
}

const basePath = (requester: DataRequester) =>
	requester.type === 'customer' ? '/store/customers/me' : '/store/guest-access';

const requesterHeaders = (requester: DataRequester) =>
	requester.type === 'guest'
		? { headers: getGuestAccessHeaders(), omitAuthorization: true }
		: {};

export const getMyDataAccess = query(async (): Promise<DataAccess> => {
	const ctx = getMedusaContext();
	const requester = await getRequester();
	if (!requester) return { requester: null, requests: [] };
	const response = await storeFetch<{ requests: DataRequest[] }>(
		ctx,
		`${basePath(requester)}/data-requests`,
		requesterHeaders(requester)
	);
	return { requester, requests: response.requests };
});

export const exportMyPersonalData = command(async () => {
	const ctx = getMedusaContext();
	const requester = await getRequester();
	if (!requester) throw new Error('Sign in or verify an order to export personal data.');
	return storeFetch<Record<string, unknown>>(
		ctx,
		`${basePath(requester)}/data-export`,
		requesterHeaders(requester)
	);
});

const deletionRequest = v.object({
	confirmed: v.boolean(),
	note: v.optional(v.pipe(v.string(), v.maxLength(1000)))
});

export const requestMyDataDeletion = command(deletionRequest, async ({ confirmed, note }) => {
	if (!confirmed) throw new Error('Confirmation is required to request deletion.');
	const ctx = getMedusaContext();
	const requester = await getRequester();
	if (!requester) throw new Error('Sign in or verify an order to request deletion.');
	return storeFetch<{ already_requested: boolean }>(
		ctx,
		`${basePath(requester)}/deletion-request`,
		{
			method: 'POST',
			body: note?.trim() ? { note: note.trim() } : {},
			...requesterHeaders(requester)
		}
	);
});
