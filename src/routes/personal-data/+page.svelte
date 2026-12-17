<script lang="ts">
	import { t, l, formatDate } from '#lib/i18n/index.js';
	import { getMyDataAccess, exportMyPersonalData, requestMyDataDeletion } from '#lib/medusa/privacy.remote.js';
	import type { DataRequest } from '#lib/medusa/privacy.remote.js';
	import { safe } from '#lib/medusa/safe.js';
	import { Metadata } from '#lib/components/ui/seo/index.js';
	import * as XLSX from 'xlsx';

	const result = $derived(
		await safe(() => getMyDataAccess())
	);

	let exporting = $state(false);
	let exportError = $state(false);
	let deleting = $state(false);
	let deletionConfirmed = $state(false);
	let deletionNote = $state('');
	let deletionDone = $state(false);
	let deletionAlreadyRequested = $state(false);
	let deletionError = $state(false);

	function record(value: unknown): Record<string, unknown> | null {
		return typeof value === 'object' && value !== null && !Array.isArray(value)
			? (value as Record<string, unknown>)
			: null;
	}

	function cellValue(value: unknown): string | number | boolean {
		if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
		if (value == null) return '';
		return JSON.stringify(value);
	}

	function sheetName(value: string, used: Set<string>): string {
		const base = value.replace(/[\\/?*:\[\]]/g, ' ').trim().slice(0, 31) || 'Personal Data';
		let name = base;
		let suffix = 2;
		while (used.has(name.toLowerCase())) {
			const ending = ` ${suffix++}`;
			name = `${base.slice(0, 31 - ending.length)}${ending}`;
		}
		used.add(name.toLowerCase());
		return name;
	}

	function downloadSpreadsheet(data: Record<string, unknown>) {
		const workbook = XLSX.utils.book_new();
		const usedSheetNames = new Set<string>();

		for (const [key, value] of Object.entries(data)) {
			if (Array.isArray(value)) {
				const records = value.map(record);
				const fields = [...new Set(records.flatMap((item) => item ? Object.keys(item) : []))];
				const rows: (string | number | boolean)[][] = fields.length
					? [
							fields,
							...records
								.filter((item): item is Record<string, unknown> => item !== null)
								.map((item) => fields.map((field) => cellValue(item[field])))
						]
					: [['Value'], ...value.map((item) => [cellValue(item)])];
				XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), sheetName(key, usedSheetNames));
				continue;
			}

			const object = record(value);
			const rows = object
				? [['Field', 'Value'], ...Object.entries(object).map(([field, item]) => [field, cellValue(item)])]
				: [['Field', 'Value'], [key, cellValue(value)]];
			XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), sheetName(key, usedSheetNames));
		}

		if (!workbook.SheetNames.length) {
			XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['Field', 'Value']]), 'Personal Data');
		}
		XLSX.writeFile(workbook, `wild-coral-personal-data-${new Date().toISOString().slice(0, 10)}.xlsx`);
	}

	async function downloadData() {
		if (exporting) return;
		exporting = true;
		exportError = false;
		try {
			const data = await exportMyPersonalData();
			downloadSpreadsheet(data);
		} catch {
			exportError = true;
		} finally {
			exporting = false;
		}
	}

	async function requestDeletion(event: SubmitEvent) {
		event.preventDefault();
		if (deleting) return;
		deleting = true;
		deletionError = false;
		try {
			const result = await requestMyDataDeletion({
				confirmed: deletionConfirmed,
				...(deletionNote.trim() ? { note: deletionNote.trim() } : {})
			});
			deletionAlreadyRequested = result.already_requested;
			deletionDone = true;
		} catch {
			deletionError = true;
		} finally {
			deleting = false;
		}
	}

	const requestType = (type: DataRequest['type']) => type === 'export' ? t('Data export') : t('Data deletion');
	const requestStatus = (status: DataRequest['status']) => t('Data request status: {status}', { status });
</script>

<Metadata config={{ title: t('Personal data'), noindex: true }} />

<div class="mx-auto min-h-screen max-w-4xl px-6 py-16 md:px-12 md:py-24">
	<h1 class="font-serif text-4xl md:text-5xl">{t('Personal data')}</h1>
	<p class="mt-4 max-w-2xl text-sm leading-relaxed text-gray-600">
		{t('Access a copy of the personal data associated with your Wild Coral account or request its deletion.')}
	</p>

	{#if result.error}
		<p role="alert" class="mt-8 text-sm text-red-700">{t('Your account data could not be loaded. Please try again.')}</p>
	{:else if !result.data?.requester}
		<section class="mt-10 border-2 border-gray-200 p-6 md:p-8">
			<h2 class="font-serif text-2xl">{t('Verify your identity to manage personal data')}</h2>
			<p class="mt-3 text-sm text-gray-600">{t('Sign in to your account or verify an order to export your data or request deletion.')}</p>
			<div class="mt-6 flex flex-wrap gap-3">
				<a href={l('/account?auth=login')} class="inline-block bg-gray-900 px-7 py-3 text-xs uppercase tracking-[0.15em] text-white hover:bg-gray-800">
					{t('Sign In')}
				</a>
				<a href={`${l('/order-track')}?next=${encodeURIComponent(l('/personal-data'))}`} class="inline-block border-2 border-gray-900 px-7 py-3 text-xs uppercase tracking-[0.15em] hover:bg-gray-100">
					{t('Verify an order')}
				</a>
			</div>
		</section>
	{:else}
		<p class="mt-6 text-sm font-medium">{result.data.requester.email}</p>
		{#if result.data.requester.type === 'guest'}
			<p class="mt-2 text-sm text-gray-600">{t('You are accessing data using a verified order session.')}</p>
		{/if}

		<section class="mt-10 border-2 border-gray-200 p-6 md:p-8">
			<h2 class="font-serif text-2xl">{t('Download your data')}</h2>
			<p class="mt-3 text-sm leading-relaxed text-gray-600">{t('Download an Excel spreadsheet of the personal data associated with your account.')}</p>
			<button
				type="button"
				onclick={downloadData}
				disabled={exporting}
				class="mt-6 bg-gray-900 px-7 py-3 text-xs uppercase tracking-[0.15em] text-white hover:bg-gray-800 disabled:opacity-50"
			>
				{exporting ? t('Preparing download…') : t('Download Excel data')}
			</button>
			{#if exportError}
				<p role="alert" class="mt-4 text-sm text-red-700">{t('Your data export could not be created. Please try again later.')}</p>
			{/if}
		</section>

		<section class="mt-8 border-2 border-gray-200 p-6 md:p-8">
			<h2 class="font-serif text-2xl">{t('Request data deletion')}</h2>
			{#if deletionDone}
				<p role="status" class="mt-4 text-sm text-green-800">
					{deletionAlreadyRequested ? t('A deletion request is already in progress.') : t('Your deletion request has been submitted.')}
				</p>
			{:else}
				<p class="mt-3 text-sm leading-relaxed text-gray-600">{t('You can request deletion of your account and associated personal data. This request is reviewed before processing.')}</p>
				<form onsubmit={requestDeletion} class="mt-6 space-y-5">
					<label class="block text-xs uppercase tracking-wider">
						{t('Additional information (optional)')}
						<textarea bind:value={deletionNote} maxlength="1000" rows="3" class="mt-2 block w-full border border-gray-300 p-3 text-sm"></textarea>
					</label>
					<label class="flex items-start gap-3 text-sm">
						<input type="checkbox" bind:checked={deletionConfirmed} required class="mt-1" />
						<span>{t('I confirm that I want to request deletion of my personal data.')}</span>
					</label>
					{#if deletionError}
						<p role="alert" class="text-sm text-red-700">{t('Your deletion request could not be submitted. Please try again.')}</p>
					{/if}
					<button type="submit" disabled={deleting} class="border-2 border-red-800 px-7 py-3 text-xs uppercase tracking-[0.15em] text-red-800 hover:bg-red-50 disabled:opacity-50">
						{deleting ? t('Submitting…') : t('Submit deletion request')}
					</button>
				</form>
			{/if}
		</section>

		{#if result.data.requests.length}
			<section class="mt-10">
				<h2 class="font-serif text-2xl">{t('Previous data requests')}</h2>
				<ul class="mt-4 divide-y divide-gray-200 border-y border-gray-200">
					{#each result.data.requests as request (request.id)}
						<li class="flex flex-wrap justify-between gap-3 py-4 text-sm">
							<span>{requestType(request.type)} · {formatDate(request.created_at)}</span>
							<span class="text-gray-600">{requestStatus(request.status)}</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	{/if}
</div>
