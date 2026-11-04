/**
 * Esportazione dei dati dell'utente in JSON. Funzioni pure, senza accesso al database:
 * ricevono il libretto (`getTranscript`) e producono gli stessi formati accettati
 * dall'importazione (`parseImport` e `parsePlannedImport` in `exam-import.js`),
 * cosi' i file esportati si possono reimportare cosi' come sono.
 */
import { GRADE_LODE } from '#lib/grade-rules.js';

/** @typedef {import('./exams.js').TranscriptExam} TranscriptExam */
/** @typedef {import('#lib/difficulty-rules.js').Difficulty} Difficulty */

/** @typedef {'passed' | 'planned' | 'all'} ExportKind */

/** @type {readonly ExportKind[]} */
export const EXPORT_KINDS = ['passed', 'planned', 'all'];

/** Versione del formato dell'esportazione completa (`all`). */
export const EXPORT_VERSION = 1;

/**
 * @param {unknown} value
 * @returns {value is ExportKind}
 */
export const isExportKind = (value) =>
	typeof value === 'string' && /** @type {readonly string[]} */ (EXPORT_KINDS).includes(value);

/**
 * Riga degli esami sostenuti (un tentativo), formato di `parseImport`.
 * @typedef {{
 * 	name: string,
 * 	cfu: number,
 * 	date: string,
 * 	grade: number | '30L' | null,
 * 	rejected?: true,
 * 	teacher?: string,
 * 	difficulty?: Difficulty,
 * 	notes?: string,
 * }} PassedExportRow
 */

/**
 * Riga degli esami da sostenere, formato di `parsePlannedImport`.
 * @typedef {{
 * 	name: string,
 * 	cfu: number,
 * 	date: string | null,
 * 	teacher?: string,
 * 	difficulty?: Difficulty,
 * }} PlannedExportRow
 */

/**
 * @typedef {{
 * 	name: string,
 * 	email: string,
 * 	nickname: string | null,
 * 	degreeCourse: string | null,
 * 	university: string | null,
 * 	totalCfu: number | null,
 * }} ExportProfile
 */

/**
 * Voto nel formato dell'importazione: 31 diventa "30L", null resta null (ritirato/assente).
 * @param {number | null} grade
 * @returns {number | '30L' | null}
 */
export const exportGrade = (grade) => (grade === GRADE_LODE ? '30L' : grade);

/**
 * Un tentativo per riga, per tutti gli esami del libretto, in ordine di data e poi di nome.
 * I campi facoltativi compaiono solo se valorizzati; docente e difficolta' sono quelli
 * dell'esame nel libretto e si ripetono su ogni suo tentativo.
 * @param {TranscriptExam[]} transcript
 * @returns {PassedExportRow[]}
 */
export function toPassedExport(transcript) {
	/** @type {{ row: PassedExportRow, id: number }[]} */
	const rows = [];
	for (const exam of transcript) {
		for (const attempt of exam.attempts) {
			/** @type {PassedExportRow} */
			const row = {
				name: exam.name,
				cfu: exam.cfu,
				date: attempt.date,
				grade: exportGrade(attempt.grade)
			};
			if (attempt.rejected) row.rejected = true;
			if (exam.teacher) row.teacher = exam.teacher;
			if (exam.difficulty) row.difficulty = exam.difficulty;
			if (attempt.notes) row.notes = attempt.notes;
			rows.push({ row, id: attempt.id });
		}
	}
	// Date ISO: il confronto tra stringhe segue l'ordine cronologico
	rows.sort(
		(a, b) =>
			a.row.date.localeCompare(b.row.date) || a.row.name.localeCompare(b.row.name) || a.id - b.id
	);
	return rows.map(({ row }) => row);
}

/**
 * Esami del libretto non ancora superati, con l'appello previsto (null se non fissato).
 * @param {TranscriptExam[]} transcript
 * @returns {PlannedExportRow[]}
 */
export function toPlannedExport(transcript) {
	return transcript
		.filter((exam) => exam.status !== 'passed')
		.map((exam) => {
			/** @type {PlannedExportRow} */
			const row = { name: exam.name, cfu: exam.cfu, date: exam.plannedDate };
			if (exam.teacher) row.teacher = exam.teacher;
			if (exam.difficulty) row.difficulty = exam.difficulty;
			return row;
		});
}

/**
 * Esportazione completa: profilo, esami sostenuti ed esami da sostenere.
 * @param {ExportProfile} profile
 * @param {TranscriptExam[]} transcript
 * @param {Date} now
 */
export function toFullExport(profile, transcript, now) {
	return {
		app: 'Studentplat',
		version: EXPORT_VERSION,
		exportedAt: now.toISOString(),
		profile: {
			name: profile.name,
			email: profile.email,
			nickname: profile.nickname,
			degreeCourse: profile.degreeCourse,
			university: profile.university,
			totalCfu: profile.totalCfu
		},
		passed: toPassedExport(transcript),
		planned: toPlannedExport(transcript)
	};
}

/**
 * Nome del file scaricato, es. `studentplat-passed-2026-11-04.json`.
 * @param {ExportKind} kind
 * @param {string} date `YYYY-MM-DD`
 */
export const exportFilename = (kind, date) => `studentplat-${kind}-${date}.json`;

/**
 * JSON indentato con 2 spazi e a capo finale.
 * @param {unknown} data
 */
export const toJsonText = (data) => `${JSON.stringify(data, null, 2)}\n`;
