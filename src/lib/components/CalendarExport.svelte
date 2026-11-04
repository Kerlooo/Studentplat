<script>
	import { getT } from '#lib/i18n/context.js';

	/**
	 * Download degli appelli in formato iCalendar (.ics), importabile nei calendari esterni.
	 * Link con `download`: il router di SvelteKit lo lascia al browser.
	 *
	 * @type {{ href: string }} href percorso dell'endpoint, gia' risolto dal chiamante
	 */
	let { href } = $props();

	const t = getT();
</script>

<div class="calendar-export">
	<!-- eslint-disable svelte/no-navigation-without-resolve -- percorso gia' risolto dal chiamante -->
	<a class="calendar-export-link" {href} download aria-describedby="calendar-export-hint">
		{t('calendar.export.link')}
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
	<p class="calendar-export-hint" id="calendar-export-hint">{t('calendar.export.hint')}</p>
</div>

<style>
	/*
	 * Annotazione a pie' di agenda: discreta, sotto il foglio del mese.
	 * Il filetto rosso a sinistra richiama il margine del quaderno.
	 */
	.calendar-export {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-1);
		max-width: 60ch;
		padding-left: var(--space-4);
		border-left: 2px solid var(--color-margin);
	}

	/* Link testuale con area di tocco piena (min 2.75rem come i pulsanti) */
	.calendar-export-link {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-weight: var(--weight-semibold);
		text-decoration-thickness: 1px;
		border-radius: var(--radius-xs);
	}

	.calendar-export-link:hover {
		color: var(--color-ink-strong);
		text-decoration-thickness: 2px;
	}

	.calendar-export-hint {
		color: var(--color-text-muted);
		font-size: var(--text-sm);
	}
</style>
