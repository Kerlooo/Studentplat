import { requireUser } from '#lib/server/auth.js';
import { getTranscript } from '#lib/server/exams.js';
import { translate } from '#lib/i18n/index.js';
import { buildCalendar } from '#lib/ical.js';

/**
 * Scarica gli appelli dell'utente in formato iCalendar: un evento di un giorno intero
 * per ogni esame del libretto con appello fissato e non ancora superato (passati e futuri).
 * Testi nella lingua dell'utente.
 * @type {import('./$types').RequestHandler}
 */
export async function GET({ locals }) {
	const user = requireUser(locals);
	/** @param {string} key @param {import('#lib/i18n/index.js').TranslateParams} [params] */
	const t = (key, params) => translate(locals.lang, key, params);

	const transcript = await getTranscript(user.id);
	const events = transcript
		.filter((exam) => exam.plannedDate && exam.status !== 'passed')
		.sort((a, b) => String(a.plannedDate).localeCompare(String(b.plannedDate)))
		.map((exam) => {
			const details = [];
			if (exam.teacher) details.push(t('transcript.teacherShort', { name: exam.teacher }));
			if (exam.difficulty)
				details.push(
					t('calendar.export.difficulty', { level: t(`difficulty.${exam.difficulty}`) })
				);
			return {
				uid: `user-exam-${exam.userExamId}@studentplat`,
				date: /** @type {string} */ (exam.plannedDate),
				summary: t('calendar.export.summary', { name: exam.name, cfu: exam.cfu }),
				description: details.join('\n') || null
			};
		});

	const body = buildCalendar({
		prodId: `-//Studentplat//Appelli//${locals.lang.toUpperCase()}`,
		name: t('calendar.export.calendarName'),
		events,
		now: new Date()
	});

	return new Response(body, {
		headers: {
			'Content-Type': 'text/calendar; charset=utf-8',
			'Content-Disposition': 'attachment; filename="studentplat-appelli.ics"',
			'Cache-Control': 'no-store'
		}
	});
}
