import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types.js'

export const load: PageServerLoad = ({ url }) => {
	const prefix = url.pathname.startsWith('/el/') ? '/el' : ''
	redirect(308, `${prefix}/contact`)
}
