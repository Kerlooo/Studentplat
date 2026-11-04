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
	/*
	 * Sezione del profilo dopo l'importazione, oltre un filetto come le
	 * successive (password, eliminazione). Container per la lista: la
	 * disposizione a due colonne dipende dallo spazio della sezione, non
	 * dalla finestra (accanto c'e' la navigazione della dashboard).
	 */
	.data-export {
		container-type: inline-size;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		max-width: 36rem;
		padding-top: var(--space-6);
		border-top: 1px solid var(--color-paper-edge);
	}

	/* Stessa intestazione della sezione d'importazione del profilo */
	.data-export-title {
		font-size: var(--text-xl);
		font-weight: var(--weight-bold);
		line-height: var(--leading-tight);
		color: var(--color-text);
	}

	.data-export-text {
		max-width: 60ch;
		color: var(--color-text-muted);
	}

	/*
	 * Indice dei file come righe di una pagina: un filetto tratteggiato tra
	 * una voce e l'altra. Mobile: pulsante a tutta larghezza e spiegazione sotto.
	 */
	.data-export-list {
		display: grid;
		align-self: stretch;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.data-export-item {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		padding-block: var(--space-4);
	}

	.data-export-item + .data-export-item {
		border-top: 1px dashed var(--color-paper-edge);
	}

	.data-export-link {
		align-self: stretch;
	}

	.data-export-hint {
		max-width: 60ch;
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	/* Nota a margine sul reimport: filetto rosso come il margine del quaderno */
	.data-export-note {
		max-width: 60ch;
		margin-top: var(--space-2);
		padding-left: var(--space-4);
		border-left: 2px solid var(--color-margin);
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	/*
	 * Con spazio sufficiente: pulsanti in colonna di larghezza uguale (subgrid
	 * sulla colonna comune) e spiegazione accanto, centrata sulla riga.
	 */
	@container (min-width: 30rem) {
		.data-export-list {
			grid-template-columns: max-content 1fr;
			column-gap: var(--space-5);
		}

		.data-export-item {
			display: grid;
			grid-column: 1 / -1;
			grid-template-columns: subgrid;
			align-items: center;
		}

		.data-export-link {
			align-self: center;
		}
	}
</style>
