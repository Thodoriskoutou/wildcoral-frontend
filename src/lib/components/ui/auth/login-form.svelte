<script lang="ts">
	import type { Snippet } from 'svelte'
	import { loginCustomer } from '#lib/medusa/customer-auth.remote.js'
	import { getCustomer } from 'sveltekit-medusa-sdk/customer'
	import { cn } from '#lib/utils.js'
	import { createAuthForm } from './create-auth-form.svelte.js'
	import { loginMessages } from './auth-messages.js'
	import type { AuthMessages, AuthResult } from './types.js'

	let {
		messages = loginMessages,
		onsuccess,
		onswitch,
		onerror,
		onverificationrequired,
		class: className = '',
		children
	}: {
		messages?: AuthMessages
		onsuccess?: () => void
		onswitch?: (mode: string) => void
		onerror?: (result: AuthResult) => void
		onverificationrequired?: (email?: string) => void
		class?: string
		children: Snippet
	} = $props()

	const auth = createAuthForm(() => ({
		form: loginCustomer,
		messages,
		onOk: () => getCustomer().refresh(),
		onsuccess,
		onswitch,
		onerror,
		onverificationrequired
	}))
</script>

<form {...auth.enhanced} oninput={auth.clearError} class={cn('flex flex-col gap-4', className)}>
	{@render children()}
</form>
