<script lang="ts">
	import { page } from '$app/state';
	import { t, l, formatDate } from '#lib/i18n/index.js';
	import { formatPrice } from '#lib/medusa/catalog.js';
	import { createReturnRequest, getOrderReturns, getReturnEligibility } from '#lib/medusa/returns.remote.js';
	import type { CustomerReturn, ReturnEligibility } from '#lib/medusa/returns.remote.js';
	import { safe } from '#lib/medusa/safe.js';
	import { Metadata } from '#lib/components/ui/seo/index.js';

	type Selection = { selected: boolean; quantity: number; reason: string; note: string };
	const orderId = $derived(page.params.id ?? '');
	const backHref = $derived(
		page.url.searchParams.get('back') === '/order-track' ? '/order-track' : `/account/orders/${orderId}`
	);
	const result = $derived(
		await safe(async () => {
			const [eligibility, returns] = await Promise.all([
				getReturnEligibility(orderId),
				getOrderReturns(orderId)
			]);
			return { eligibility, returns };
		})
	);

	let selections = $state<Record<string, Selection>>({});
	let remedy = $state<'refund' | 'exchange'>('refund');
	let note = $state('');
	let submitting = $state(false);
	let submitError = $state(false);
	let submitted = $state<CustomerReturn[] | null>(null);

	const eligibility = $derived(result.data?.eligibility);
	const existingReturns = $derived(result.data?.returns ?? []);
	const chosenReasons = $derived(
		(eligibility?.items ?? []).flatMap((item) => {
			const selection = selectionFor(item);
			const reason = item.reasons.find((option) => option.value === selection.reason);
			return selection.selected && reason ? [reason] : [];
		})
	);
	const askRemedy = $derived(chosenReasons.some((reason) => reason.customer_chooses_remedy));
	const storeDecides = $derived(chosenReasons.some((reason) => !reason.customer_chooses_remedy));
	const money = (amount: number) => formatPrice(amount, eligibility?.order.currency_code.toUpperCase() ?? 'EUR');

	function selectionFor(item: ReturnEligibility['items'][number]): Selection {
		return selections[item.line_item_id] ?? {
			selected: false,
			quantity: 1,
			reason: item.reasons.find((reason) => reason.allowed)?.value ?? '',
			note: ''
		};
	}

	function updateSelection(item: ReturnEligibility['items'][number], patch: Partial<Selection>) {
		selections = {
			...selections,
			[item.line_item_id]: { ...selectionFor(item), ...patch }
		};
	}

	async function submit() {
		if (!eligibility || submitting) return;
		const items = eligibility.items.flatMap((item) => {
			const selection = selectionFor(item);
			if (!selection?.selected) return [];
			return [{
				line_item_id: item.line_item_id,
				quantity: selection.quantity,
				reason: selection.reason,
				...(selection.note.trim() ? { note: selection.note.trim() } : {})
			}];
		});
		if (!items.length || items.some((item) => !item.reason)) {
			submitError = true;
			return;
		}

		submitting = true;
		submitError = false;
		try {
			const response = await createReturnRequest({
				orderId,
				...(askRemedy ? { remedy } : {}),
				...(note.trim() ? { note: note.trim() } : {}),
				items
			});
			submitted = response.returns;
		} catch {
			submitError = true;
		} finally {
			submitting = false;
		}
	}
</script>

<Metadata config={{ title: t('Request a return'), noindex: true }} />

<div class="mx-auto min-h-screen max-w-4xl px-6 py-16 md:px-12 md:py-24">
	<a href={l(backHref)} class="mb-8 inline-block text-sm underline">{t('Back to order')}</a>
	<h1 class="font-serif text-4xl md:text-5xl">{t('Request a return')}</h1>

	{#if result.error}
		<p role="alert" class="mt-8 text-sm text-red-700">{t('Return details could not be loaded. Please try again.')}</p>
	{:else if eligibility && !eligibility.can_return}
		<p class="mt-6 text-sm leading-relaxed text-gray-600">{t('This order is not currently eligible for a return.')}</p>
	{:else if eligibility}
		<p class="mt-4 text-sm text-gray-600">
			{t('Order {number}', { number: eligibility.order.display_id })}
		</p>

		{#if submitted}
			<div role="status" class="mt-8 border-2 border-gray-200 p-6">
				<h2 class="font-serif text-2xl">{t('Return request received')}</h2>
				<p class="mt-2 text-sm text-gray-600">{t('We have received your return request and will review it.')}</p>
				{#each submitted as created (created.id)}
					{#if created.estimated_refund !== null}
						<p class="mt-3 text-sm text-gray-600">{t('Estimated refund: {amount}', { amount: money(created.estimated_refund) })}</p>
					{/if}
				{/each}
			</div>
		{:else}
			<form onsubmit={(event) => { event.preventDefault(); void submit(); }} class="mt-8 space-y-8">
				<fieldset class="space-y-5">
					<legend class="mb-4 text-xs uppercase tracking-[0.2em]">{t('Choose the items to return')}</legend>
					{#each eligibility.items as item (item.line_item_id)}
						{@const selection = selectionFor(item)}
						<div class="border-2 border-gray-200 p-5">
							<label class="flex items-start gap-3">
								<input
									type="checkbox"
									checked={selection.selected}
									onchange={(event) => updateSelection(item, { selected: event.currentTarget.checked })}
									disabled={!item.reasons.some((reason) => reason.allowed)}
									class="mt-1"
								/>
								<span>
									<span class="block text-sm">{item.title}</span>
									{#if item.variant_title}<span class="mt-1 block text-sm text-gray-600">{item.variant_title}</span>{/if}
									<span class="mt-1 block text-xs text-gray-500">{t('Returnable quantity: {count}', { count: item.returnable_quantity })}</span>
									{#if !item.reasons.some((reason) => reason.allowed)}
										<span class="mt-1 block text-xs text-gray-500">{t('This item is not currently returnable.')}</span>
									{/if}
								</span>
							</label>

							{#if selection.selected}
								{@const selectedReason = item.reasons.find((reason) => reason.value === selection.reason)}
								<div class="mt-5 grid gap-4 md:grid-cols-2">
									<label class="text-xs uppercase tracking-wider">
										{t('Quantity')}
										<select
											value={selection.quantity}
											onchange={(event) => updateSelection(item, { quantity: Number(event.currentTarget.value) })}
											class="mt-2 block w-full border border-gray-300 p-3 text-sm"
										>
											{#each Array.from({ length: item.returnable_quantity }, (_, index) => index + 1) as quantity (quantity)}
												<option value={quantity}>{quantity}</option>
											{/each}
										</select>
									</label>
									<label class="text-xs uppercase tracking-wider">
										{t('Reason for return')}
										<select
											value={selection.reason}
											onchange={(event) => updateSelection(item, { reason: event.currentTarget.value })}
											required
											class="mt-2 block w-full border border-gray-300 p-3 text-sm"
										>
											{#each item.reasons.filter((reason) => reason.allowed) as reason (reason.value)}
												<option value={reason.value}>{reason.label} · {t('Until {date}', { date: formatDate(reason.deadline) })}</option>
											{/each}
										</select>
									</label>
									{#if selectedReason}
										<p class="text-xs text-gray-600 md:col-span-2">
											{selectedReason.customer_pays_shipping && eligibility.return_shipping.fee !== null
												? t('You pay the return shipping fee: {amount}', { amount: money(eligibility.return_shipping.fee) })
												: t('Wild Coral covers return shipping.')}
										</p>
									{/if}
								</div>
								<label class="mt-4 block text-xs uppercase tracking-wider">
									{t('Additional details (optional)')}
									<textarea
										value={selection.note}
										oninput={(event) => updateSelection(item, { note: event.currentTarget.value })}
										maxlength="1000"
										rows="2"
										class="mt-2 block w-full border border-gray-300 p-3 text-sm"
									></textarea>
								</label>
							{/if}
						</div>
					{/each}
				</fieldset>

				{#if askRemedy}
					<fieldset class="space-y-3">
						<legend class="text-xs uppercase tracking-wider">{t('Preferred resolution')}</legend>
						<label class="flex items-center gap-3 text-sm">
							<input type="radio" bind:group={remedy} value="refund" />
							{t('Refund')}
						</label>
						<label class="flex items-center gap-3 text-sm">
							<input type="radio" bind:group={remedy} value="exchange" />
							{t('Exchange')}
						</label>
					</fieldset>
				{/if}
				{#if storeDecides}
					<p class="text-sm text-gray-600">{t('Wild Coral will determine the appropriate resolution for these return reasons.')}</p>
				{/if}
				{#if eligibility.return_shipping.fee !== null}
					<p class="text-sm text-gray-600">
						{t('Return shipping fee: {amount}', { amount: money(eligibility.return_shipping.fee) })}
					</p>
				{/if}
				<label class="block text-xs uppercase tracking-wider">
					{t('Note (optional)')}
					<textarea bind:value={note} maxlength="1000" rows="3" class="mt-2 block w-full border border-gray-300 p-3 text-sm"></textarea>
				</label>

				{#if submitError}
					<p role="alert" class="text-sm text-red-700">{t('Select at least one eligible item and a return reason, then try again.')}</p>
				{/if}
				<button type="submit" disabled={submitting} class="bg-gray-900 px-8 py-4 text-xs uppercase tracking-[0.2em] text-white hover:bg-gray-800 disabled:opacity-50">
					{submitting ? t('Submitting…') : t('Submit return request')}
				</button>
			</form>
		{/if}

		{#if existingReturns.length}
			<section class="mt-14 border-t border-gray-200 pt-8">
				<h2 class="mb-4 font-serif text-2xl">{t('Previous return requests')}</h2>
				<ul class="space-y-3">
					{#each existingReturns as returnRequest (returnRequest.id)}
						<li class="border border-gray-200 p-4 text-sm">
							<p>{t('Return status: {status}', { status: returnRequest.status })}</p>
							<p class="mt-1 text-gray-500">{t('Submitted {date}', { date: formatDate(returnRequest.created_at) })}</p>
							{#if returnRequest.estimated_refund !== null}
								<p class="mt-1 text-gray-600">{t('Estimated refund: {amount}', { amount: money(returnRequest.estimated_refund) })}</p>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	{/if}
</div>
