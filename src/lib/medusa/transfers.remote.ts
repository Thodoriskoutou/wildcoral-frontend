import { command } from '$app/server';
import * as v from 'valibot';
import { getMedusaContext } from 'sveltekit-medusa-sdk/server';

const transferDecision = v.object({
	orderId: v.pipe(v.string(), v.nonEmpty()),
	token: v.pipe(v.string(), v.nonEmpty()),
	decision: v.picklist(['accept', 'decline'])
});

export const requestOrderTransfer = command(v.pipe(v.string(), v.nonEmpty()), async (orderId) => {
	const ctx = getMedusaContext();
	return ctx.client.store.order.requestTransfer(orderId, {}, { fields: 'id,email' }, ctx.headers());
});

export const decideOrderTransfer = command(transferDecision, async ({ orderId, token, decision }) => {
	const ctx = getMedusaContext();
	return decision === 'accept'
		? ctx.client.store.order.acceptTransfer(orderId, { token }, {}, ctx.headers())
		: ctx.client.store.order.declineTransfer(orderId, { token }, {}, ctx.headers());
});
