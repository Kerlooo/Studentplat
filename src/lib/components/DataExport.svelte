<script>
	import { getT } from '#lib/i18n/context.js';

	/**
	 * Download dei propri dati in JSON (endpoint `/dashboard/profile/export?kind=`).
	 * Link con `download`: il router di SvelteKit li lascia al browser, funzionano senza JavaScript.
	 *
	 * @type {{ exportPath: string }} exportPath percorso dell'endpoint, gia' risolto dal chiamante
	 */
	let { exportPath } = $props();

	const t = getT();

	const files = /** @type {const} */ (['all', 'passed', 'planned']);
</script>

<section class="data-export" aria-labelledby="data-export-title">
	<h2 class="data-export-title" id="data-export-title">{t('profile.export.title')}</h2>
	<p class="data-export-text">{t('profile.export.text')}</p>

	<ul class="data-export-list" aria-label={t('profile.export.listLabel')}>
		{#each files as kind (kind)}
			<li class="data-export-item">
				<!-- eslint-disable svelte/no-navigation-without-resolve -- percorso gia' risolto, si aggiunge solo ?kind -->
				<a
					class="button button-secondary data-export-link"
					href={`${exportPath}?kind=${kind}`}
					download
					aria-describedby="data-export-hint-{kind}"
				>
					{t(`profile.export.${kind}`)}
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
				<p class="data-export-hint" id="data-export-hint-{kind}">
					{t(`profile.export.${kind}Hint`)}
				</p>
			</li>
		{/each}
	</ul>

	<p class="data-export-note">{t('profile.export.reimport')}</p>
</section>

<style>
	.data-export {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		max-width: 36rem;
	}

	/* Stessa intestazione della sezione d'importazione del profilo */
	.data-export-title {
		font-size: var(--text-xl);
		font-weight: var(--weight-bold);
		line-height: var(--leading-tight);
		color: var(--color-text);
	}

	.data-export-text,
	.data-export-hint,
	.data-export-note {
		max-width: 60ch;
		color: var(--color-text-muted);
	}

	.data-export-list {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		margin: var(--space-2) 0 0;
		padding: 0;
		list-style: none;
	}

	.data-export-item {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
	}
</style>
