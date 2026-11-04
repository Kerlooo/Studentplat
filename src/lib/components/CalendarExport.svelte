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
	.calendar-export {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		max-width: 60ch;
	}

	.calendar-export-hint {
		color: var(--color-text-muted);
		font-size: var(--text-sm);
	}
</style>
