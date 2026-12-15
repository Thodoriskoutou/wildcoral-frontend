import { command, query } from '$app/server';
import * as v from 'valibot';
import { getMedusaContext } from 'sveltekit-medusa-sdk/server';
import { storeFetch } from './store-fetch.server.js';
import { getGuestAccessHeaders } from './guest-access.server.js';

const requesterOptions = () => {
	const ctx = getMedusaContext();
	const isCustomer = Object.keys(ctx.headers()).some((name) => name.toLowerCase() === 'authorization');
	return isCustomer ? {} : { headers: getGuestAccessHeaders(), omitAuthorization: true };
};

export type ReturnReasonOption = {
	value: string;
	label: string;
	allowed: boolean;
	deadline: string;
	customer_pays_shipping: boolean;
	customer_chooses_remedy: boolean;
};

export type ReturnEligibility = {
	order: { id: string; display_id: number; currency_code: string; email: string };
	return_shipping: { option_id: string | null; name: string | null; fee: number | null };
	can_return: boolean;
	items: {
		line_item_id: string;
		title: string;
		variant_title: string | null;
		thumbnail: string | null;
		quantity: number;
		returnable_quantity: number;
		unit_total: number;
		reasons: ReturnReasonOption[];
	}[];
};

export type CustomerReturn = {
	id: string;
	status: string;
	created_at: string;
	remedy: string | null;
	shipping_fee: number | null;
	estimated_refund: number | null;
	items: { line_item_id: string; quantity: number; reason: string | null }[];
};

const getEligibility = async (orderId: string) => {
	const ctx = getMedusaContext();
	const response = await storeFetch<{ eligibility: ReturnEligibility }>(
		ctx,
		`/store/customer-returns/orders/${encodeURIComponent(orderId)}`,
		requesterOptions()
	);
	return response.eligibility;
};

export const getReturnEligibility = query(v.pipe(v.string(), v.nonEmpty()), getEligibility);

export const getOrderReturns = query(v.pipe(v.string(), v.nonEmpty()), async (orderId) => {
	const ctx = getMedusaContext();
	const response = await storeFetch<{ returns: CustomerReturn[] }>(ctx, '/store/customer-returns', {
		query: { order_id: orderId },
		...requesterOptions()
	});
	return response.returns;
});

const requestSchema = v.object({
	orderId: v.pipe(v.string(), v.nonEmpty()),
	remedy: v.optional(v.picklist(['refund', 'exchange'])),
	note: v.optional(v.pipe(v.string(), v.maxLength(1000))),
	items: v.pipe(
		v.array(v.object({
			line_item_id: v.pipe(v.string(), v.nonEmpty()),
			quantity: v.pipe(v.number(), v.integer(), v.minValue(1)),
			reason: v.pipe(v.string(), v.nonEmpty()),
			note: v.optional(v.pipe(v.string(), v.maxLength(1000)))
		})),
		v.minLength(1)
	)
});

export const createReturnRequest = command(requestSchema, async (request) => {
	const eligibility = await getEligibility(request.orderId);
	if (!eligibility.can_return) throw new Error('This order is not eligible for a return.');

	for (const item of request.items) {
		const eligibleItem = eligibility.items.find((candidate) => candidate.line_item_id === item.line_item_id);
		const reasonAllowed = eligibleItem?.reasons.some((reason) => reason.value === item.reason && reason.allowed);
		if (!eligibleItem || !reasonAllowed || item.quantity > eligibleItem.returnable_quantity) {
			throw new Error('The selected return items are no longer eligible.');
		}
	}

	const ctx = getMedusaContext();
	return storeFetch<{ returns: CustomerReturn[] }>(ctx, '/store/customer-returns', {
		method: 'POST',
		...requesterOptions(),
		body: {
			order_id: request.orderId,
			...(request.remedy ? { remedy: request.remedy } : {}),
			...(request.note ? { note: request.note } : {}),
			items: request.items
		}
	});
});
