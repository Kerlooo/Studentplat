<script>
	import { enhance } from '$app/forms';
	import { getT } from '#lib/i18n/context.js';
	import { PASSWORD_MAX, PASSWORD_MIN } from '#lib/auth-rules.js';
	import FormField from './FormField.svelte';

	/**
	 * Cambio password dal profilo. Le password non tornano mai dal server:
	 * senza JavaScript i campi ricompaiono vuoti; con use:enhance restano
	 * quelli digitati dopo un errore e si svuotano dopo il successo.
	 *
	 * @type {{
	 * 	errors?: { currentPassword?: string, newPassword?: string, confirmPassword?: string, general?: string },
	 * 	changed?: boolean,
	 * }}
	 */
	let { errors = {}, changed = false } = $props();

	const t = getT();
	let pending = $state(false);

	const lengths = { min: PASSWORD_MIN, max: PASSWORD_MAX };
</script>

<section class="change-password" aria-labelledby="change-password-title">
	<h2 class="change-password-title" id="change-password-title">{t('profile.password.title')}</h2>
	<p class="change-password-text">{t('profile.password.text')}</p>

	<form
		class="change-password-form"
		method="POST"
		action="?/changePassword"
		use:enhance={() => {
			pending = true;
			return async ({ update }) => {
				// reset di default: dopo il successo i campi si svuotano
				await update();
				pending = false;
			};
		}}
	>
		{#if errors.general}
			<p class="form-error" role="alert">{t(errors.general)}</p>
		{/if}

		<FormField
			id="change-password-current"
			name="currentPassword"
			type="password"
			label={t('profile.password.current')}
			error={errors.currentPassword}
			autocomplete="current-password"
			maxlength={PASSWORD_MAX}
			required
		/>
		<FormField
			id="change-password-new"
			name="newPassword"
			type="password"
			label={t('profile.password.new')}
			hint={t('auth.hints.passwordMin', lengths)}
			error={errors.newPassword}
			errorParams={lengths}
			autocomplete="new-password"
			minlength={PASSWORD_MIN}
			maxlength={PASSWORD_MAX}
			required
		/>
		<FormField
			id="change-password-confirm"
			name="confirmPassword"
			type="password"
			label={t('profile.password.confirm')}
			error={errors.confirmPassword}
			autocomplete="new-password"
			minlength={PASSWORD_MIN}
			maxlength={PASSWORD_MAX}
			required
		/>

		<div class="change-password-actions">
			<button class="button button-primary" type="submit" disabled={pending}>
				{t('profile.password.submit')}
			</button>
			<p class="change-password-status" role="status">
				{#if changed && !pending}<span class="stamp">{t('profile.password.changed')}</span>{/if}
			</p>
		</div>
	</form>
</section>

<style>
	/* Sezione del profilo tra l'import e l'eliminazione, oltre un filetto come .delete-account */
	.change-password {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-2);
		max-width: 36rem;
		padding-top: var(--space-6);
		border-top: 1px solid var(--color-paper-edge);
	}

	.change-password-title {
		font-size: var(--text-xl);
		font-weight: var(--weight-bold);
		line-height: var(--leading-tight);
		color: var(--color-text);
	}

	.change-password-text {
		max-width: 60ch;
		color: var(--color-text-muted);
	}

	.change-password-form {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		align-self: stretch;
		margin-top: var(--space-2);
	}

	.change-password-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-4) var(--space-6);
	}

	/* Conferma come in ProfileForm: timbro condiviso (.stamp in app.css) */
	.change-password-status {
		min-width: 0;
	}
</style>
