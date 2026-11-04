import { describe, it, expect } from 'vitest';
import { parseImport, parsePlannedImport } from '#lib/server/exam-import.js';
import {
	exportFilename,
	exportGrade,
	isExportKind,
	toFullExport,
	toJsonText,
	toPassedExport,
	toPlannedExport
} from '#lib/server/exam-export.js';
import { examStatus } from '#lib/grade-rules.js';

/** @typedef {import('./exams.js').TranscriptExam} TranscriptExam */

const TODAY = '2026-11-04';

let nextId = 1;

/**
 * Esame del libretto con i suoi tentativi, come lo restituisce `getTranscript`.
 * @param {Partial<TranscriptExam> & { name: string, cfu: number }} exam
 * @param {{ date: string, grade: number | null, rejected?: boolean, notes?: string | null }[]} attempts
 * @returns {TranscriptExam}
 */
function exam(exam, attempts = []) {
	const userExamId = nextId++;
	const list = attempts.map((a) => ({
		id: nextId++,
		userExamId,
		examId: userExamId,
		date: a.date,
		grade: a.grade,
		rejected: a.rejected ?? false,
		notes: a.notes ?? null
	}));
	return {
		userExamId,
		examId: userExamId,
		plannedDate: null,
		teacher: null,
		difficulty: null,
		passed: null,
		...exam,
		status: examStatus(list),
		attempts: list
	};
}

const transcript = [
	exam({ name: 'Programmazione', cfu: 9, teacher: 'Anna Verdi', difficulty: 'easy' }, [
		{ date: '2025-06-20', grade: 31 }
	]),
	exam({ name: 'Fisica', cfu: 6, plannedDate: '2026-12-10', difficulty: 'hard' }, [
		{ date: '2025-01-15', grade: null },
		{ date: '2025-07-01', grade: 24, rejected: true, notes: 'rifiutato; "da rifare"' },
		{ date: '2025-02-10', grade: 15 }
	]),
	exam({
		name: 'Analisi matematica II',
		cfu: 9,
		plannedDate: '2026-02-12',
		teacher: 'Lucia Bianchi'
	}),
	exam({ name: 'Lingua inglese B2', cfu: 3 }),
	exam({ name: 'Basi di dati', cfu: 9, plannedDate: '2025-03-01' }, [
		{ date: '2025-03-01', grade: 30, notes: 'à è ì' }
	])
];

describe('voti esportati', () => {
	it('31 diventa "30L", null resta null', () => {
		expect(exportGrade(31)).toBe('30L');
		expect(exportGrade(30)).toBe(30);
		expect(exportGrade(null)).toBeNull();
	});
});

describe('esami sostenuti', () => {
	const rows = toPassedExport(transcript);

	it('una riga per tentativo, in ordine di data', () => {
		expect(rows.map((r) => `${r.date} ${r.name}`)).toEqual([
			'2025-01-15 Fisica',
			'2025-02-10 Fisica',
			'2025-03-01 Basi di dati',
			'2025-06-20 Programmazione',
			'2025-07-01 Fisica'
		]);
	});

	it('lode, ritirato e rifiutato', () => {
		expect(rows[3]).toEqual({
			name: 'Programmazione',
			cfu: 9,
			date: '2025-06-20',
			grade: '30L',
			teacher: 'Anna Verdi',
			difficulty: 'easy'
		});
		expect(rows[0]).toEqual({
			name: 'Fisica',
			cfu: 6,
			date: '2025-01-15',
			grade: null,
			difficulty: 'hard'
		});
		expect(rows[4]).toMatchObject({ grade: 24, rejected: true, notes: 'rifiutato; "da rifare"' });
		// rejected compare solo se vero, i campi vuoti non compaiono
		expect(rows[1]).not.toHaveProperty('rejected');
		expect(rows[1]).not.toHaveProperty('notes');
		expect(rows[1]).not.toHaveProperty('teacher');
	});

	it('si reimporta con parseImport, con le stesse righe', () => {
		const result = parseImport(toJsonText(rows), TODAY);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.entries).toHaveLength(rows.length);
		expect(
			result.entries.map(({ name, cfu, date, grade, rejected, teacher, difficulty, notes }) => ({
				name,
				cfu,
				date,
				grade,
				rejected,
				teacher,
				difficulty,
				notes
			}))
		).toEqual(
			rows.map((r) => ({
				name: r.name,
				cfu: r.cfu,
				date: r.date,
				grade: r.grade === '30L' ? 31 : r.grade,
				rejected: r.rejected ?? false,
				teacher: r.teacher ?? null,
				difficulty: r.difficulty ?? null,
				notes: r.notes ?? null
			}))
		);
	});

	it('libretto senza tentativi: elenco vuoto', () => {
		expect(toPassedExport([exam({ name: 'Chimica', cfu: 6 })])).toEqual([]);
	});
});

describe('esami da sostenere', () => {
	const rows = toPlannedExport(transcript);

	it('solo gli esami non superati, con appello o null', () => {
		expect(rows).toEqual([
			{ name: 'Fisica', cfu: 6, date: '2026-12-10', difficulty: 'hard' },
			{ name: 'Analisi matematica II', cfu: 9, date: '2026-02-12', teacher: 'Lucia Bianchi' },
			{ name: 'Lingua inglese B2', cfu: 3, date: null }
		]);
	});

	it('si reimporta con parsePlannedImport, con le stesse righe', () => {
		const result = parsePlannedImport(toJsonText(rows));
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(
			result.entries.map(({ name, cfu, date, teacher, difficulty }) => ({
				name,
				cfu,
				date,
				teacher,
				difficulty
			}))
		).toEqual(
			rows.map((r) => ({
				name: r.name,
				cfu: r.cfu,
				date: r.date,
				teacher: r.teacher ?? null,
				difficulty: r.difficulty ?? null
			}))
		);
	});
});

describe('esportazione completa', () => {
	const profile = {
		name: 'Maria',
		email: 'maria@example.com',
		nickname: null,
		degreeCourse: 'Informatica',
		university: 'Unipd',
		totalCfu: 180
	};
	const now = new Date('2026-11-04T10:00:00.000Z');

	it('contiene intestazione, profilo e i due elenchi', () => {
		const data = toFullExport(profile, transcript, now);
		expect(data).toMatchObject({
			app: 'Studentplat',
			version: 1,
			exportedAt: '2026-11-04T10:00:00.000Z',
			profile
		});
		expect(data.passed).toEqual(toPassedExport(transcript));
		expect(data.planned).toEqual(toPlannedExport(transcript));
	});

	it('gli elenchi interni si reimportano', () => {
		const data = JSON.parse(toJsonText(toFullExport(profile, transcript, now)));
		expect(parseImport(JSON.stringify(data.passed), TODAY).ok).toBe(true);
		expect(parsePlannedImport(JSON.stringify(data.planned)).ok).toBe(true);
	});
});

describe('utilita', () => {
	it('tipi ammessi', () => {
		expect(['passed', 'planned', 'all'].every(isExportKind)).toBe(true);
		expect(isExportKind('other')).toBe(false);
		expect(isExportKind(null)).toBe(false);
	});

	it('nome del file e JSON indentato', () => {
		expect(exportFilename('passed', TODAY)).toBe('studentplat-passed-2026-11-04.json');
		expect(toJsonText([{ a: 1 }])).toBe('[\n  {\n    "a": 1\n  }\n]\n');
	});
});
