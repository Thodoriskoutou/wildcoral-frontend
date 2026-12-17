import { getContext, setContext } from 'svelte'

export type PriceDisplayState = { withoutVat: boolean }

const PRICE_DISPLAY = Symbol('price-display')

export function setPriceDisplayContext(state: PriceDisplayState) {
	setContext(PRICE_DISPLAY, state)
}

export function getPriceDisplayContext(): PriceDisplayState {
	return getContext<PriceDisplayState>(PRICE_DISPLAY) ?? { withoutVat: false }
}
