export type TaxCalculatedPrice = {
	calculated_amount?: number | null
	original_amount?: number | null
	calculated_amount_with_tax?: number | null
	calculated_amount_without_tax?: number | null
	original_amount_with_tax?: number | null
	original_amount_without_tax?: number | null
	currency_code?: string | null
	calculated_price?: { price_list_type?: string | null } | null
}

function record(value: unknown): Record<string, unknown> | null {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: null
}

export function customerUsesNetPrices(customer: unknown): boolean {
	const groups = record(customer)?.groups
	if (!Array.isArray(groups)) return false

	return groups.some((value) => {
		const group = record(value)
		if (!group) return false
		const name = typeof group.name === 'string' ? group.name.trim().toLowerCase() : ''
		const metadata = record(group.metadata)
		return name === 'b2b' || name === 'wholesale' || metadata?.prices_without_vat === true
	})
}

export function priceForDisplay(value: unknown, withoutVat: boolean): TaxCalculatedPrice | null {
	const price = record(value) as TaxCalculatedPrice | null
	if (!price) return null

	const calculatedAmount = withoutVat
		? price.calculated_amount_without_tax
		: price.calculated_amount_with_tax
	const originalAmount = withoutVat
		? price.original_amount_without_tax
		: price.original_amount_with_tax

	return {
		...price,
		calculated_amount:
			typeof calculatedAmount === 'number' ? calculatedAmount : price.calculated_amount,
		original_amount: typeof originalAmount === 'number' ? originalAmount : price.original_amount
	}
}

export function vatRateOf(value: unknown): number | null {
	const price = record(value)
	const withTax = price?.calculated_amount_with_tax
	const withoutTax = price?.calculated_amount_without_tax
	if (
		typeof withTax !== 'number' ||
		typeof withoutTax !== 'number' ||
		withoutTax <= 0 ||
		withTax <= withoutTax
	) {
		return null
	}

	return ((withTax - withoutTax) / withoutTax) * 100
}
