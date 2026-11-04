import { error } from '@sveltejs/kit';
import { requireUser } from '#lib/server/auth.js';
import { getTranscript } from '#lib/server/exams.js';
import { getProfile } from '#lib/server/profile.js';
import { today } from '#lib/server/form.js';
import {
	exportFilename,
	isExportKind,
	toFullExport,
	toJsonText,
	toPassedExport,
	toPlannedExport
} from '#lib/server/exam-export.js';

/**
 * Scarica i dati dell'utente in JSON: `?kind=passed|planned|all` (predefinito `all`).
 * `passed` e `planned` hanno il formato dell'importazione e si possono reimportare.
 * @type {import('./$types').RequestHandler}
 */
export async function GET({ locals, url }) {
	const user = requireUser(locals);
	const kind = url.searchParams.get('kind') ?? 'all';
	if (!isExportKind(kind)) error(400, 'kind must be passed, planned or all');

	const transcript = await getTranscript(user.id);

	/** @type {unknown} */
	let data;
	if (kind === 'passed') data = toPassedExport(transcript);
	else if (kind === 'planned') data = toPlannedExport(transcript);
	else {
		const profile = await getProfile(user.id);
		if (!profile) error(404);
		data = toFullExport({ ...profile, email: user.email }, transcript, new Date());
	}

	return new Response(toJsonText(data), {
		headers: {
			'Content-Type': 'application/json; charset=utf-8',
			'Content-Disposition': `attachment; filename="${exportFilename(kind, today())}"`,
			'Cache-Control': 'no-store'
		}
	});
}
