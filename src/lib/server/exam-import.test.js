import { describe, it, expect } from 'vitest';
import { parseImport, parsePlannedImport } from '#lib/server/exam-import.js';
import { IMPORT_MAX_BYTES, IMPORT_MAX_ITEMS } from '#lib/import-rules.js';

const TODAY = '2025-06-30';

/** @param {unknown} data */
const json = (data) => JSON.stringify(data);

/**
 * Chiavi degli errori, nella forma `riga:chiave`.
 * @param {{ ok: boolean, errors?: { row: number, key: string }[] }} result
 */
const errorKeys = (result) => (result.errors ?? []).map((e) => `${e.row}:${e.key}`);

/** @param {Record<string, unknown>} [extra] */
const passedRow = (extra = {}) => ({
	name: 'Analisi',
	cfu: 9,
	date: '2025-02-10',
	grade: 28,
	...extra
});

/** @param {Record<string, unknown>} [extra] */
const plannedRow = (extra = {}) => ({ name: 'Basi di dati', cfu: 9, ...extra });

/**
 * Esegue entrambi i parser sullo stesso testo.
 * @param {string} text
 */
const both = (text) => [parseImport(text, TODAY), parsePlannedImport(text)];

describe('controlli comuni sul testo', () => {
	it('segnala il testo vuoto', () => {
		for (const result of both('   \n'))
			expect(result).toEqual({ ok: false, errors: [{ row: 0, key: 'import.errors.empty' }] });
	});

	it('segnala il JSON non valido', () => {
		for (const result of both('[{ "name": '))
			expect(errorKeys(result)).toEqual(['0:import.errors.invalidJson']);
	});

	it('richiede un elenco', () => {
		for (const result of both(json(passedRow())))
			expect(errorKeys(result)).toEqual(['0:import.errors.notArray']);
	});

	it('rifiuta l’elenco vuoto e quello troppo lungo', () => {
		const tooMany = json(Array.from({ length: IMPORT_MAX_ITEMS + 1 }, () => ({})));
		for (const text of ['[]', tooMany])
			for (const result of both(text))
				expect(result).toEqual({
					ok: false,
					errors: [{ row: 0, key: 'import.errors.count', params: { max: IMPORT_MAX_ITEMS } }]
				});
	});

	it('rifiuta il testo oltre il limite in byte', () => {
		const text = `[${' '.repeat(IMPORT_MAX_BYTES)}]`;
		for (const result of both(text))
			expect(result).toEqual({
				ok: false,
				errors: [
					{ row: 0, key: 'import.errors.tooLarge', params: { max: IMPORT_MAX_BYTES / 1024 } }
				]
			});
	});

	it('conta i byte e non i caratteri', () => {
		// 'à' occupa due byte: la lunghezza in caratteri resta sotto il limite
		const text = `["${'à'.repeat(IMPORT_MAX_BYTES / 2)}"]`;
		expect(text.length).toBeLessThan(IMPORT_MAX_BYTES);
		expect(errorKeys(parsePlannedImport(text))).toEqual(['0:import.errors.tooLarge']);
	});

	it('segnala gli elementi che non sono oggetti, con la loro riga', () => {
		const text = json([plannedRow(), null, [], 'x', 3]);
		expect(errorKeys(parsePlannedImport(text))).toEqual([
			'2:import.errors.notObject',
			'3:import.errors.notObject',
			'4:import.errors.notObject',
			'5:import.errors.notObject'
		]);
	});
});

describe('parseImport', () => {
	it('legge le righe valide con i valori predefiniti', () => {
		const result = parseImport(json([passedRow()]), TODAY);
		expect(result).toEqual({
			ok: true,
			entries: [
				{
					row: 1,
					name: 'Analisi',
					cfu: 9,
					date: '2025-02-10',
					grade: 28,
					rejected: false,
					teacher: null,
					difficulty: null,
					notes: null
				}
			]
		});
	});

	it('legge tutti i campi facoltativi e normalizza i testi', () => {
		const result = parseImport(
			json([
				passedRow({
					name: '  Analisi   matematica ',
					grade: '30L',
					teacher: '  Mario Rossi ',
					difficulty: 'hard',
					notes: ' ottimo '
				}),
				passedRow({ name: 'Fisica', grade: 25, rejected: true, teacher: '', notes: null }),
				passedRow({ name: 'Chimica', grade: null, date: TODAY })
			]),
			TODAY
		);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.entries[0]).toMatchObject({
			name: 'Analisi matematica',
			grade: 31,
			teacher: 'Mario Rossi',
			difficulty: 'hard',
			notes: 'ottimo'
		});
		expect(result.entries[1]).toMatchObject({ row: 2, rejected: true, teacher: null, notes: null });
		expect(result.entries[2]).toMatchObject({ row: 3, grade: null, date: TODAY });
	});

	it('ammette lo stesso esame su piu righe (piu tentativi)', () => {
		const result = parseImport(
			json([passedRow({ grade: 15 }), passedRow({ date: '2025-03-10' })]),
			TODAY
		);
		expect(result.ok).toBe(true);
	});

	it('valida nome e CFU', () => {
		const result = parseImport(
			json([
				passedRow({ name: '   ' }),
				passedRow({ name: 42 }),
				passedRow({ name: 'x'.repeat(151) }),
				passedRow({ cfu: 0 }),
				passedRow({ cfu: 31 }),
				passedRow({ cfu: 6.5 }),
				passedRow({ cfu: '6' })
			]),
			TODAY
		);
		expect(errorKeys(result)).toEqual([
			'1:import.errors.nameRequired',
			'2:import.errors.nameRequired',
			'3:import.errors.nameTooLong',
			'4:import.errors.cfuInvalid',
			'5:import.errors.cfuInvalid',
			'6:import.errors.cfuInvalid',
			'7:import.errors.cfuInvalid'
		]);
		expect(result.ok ? [] : result.errors[3].params).toEqual({ min: 1, max: 30 });
	});

	it('accetta un nome di 150 caratteri', () => {
		expect(parseImport(json([passedRow({ name: 'x'.repeat(150) })]), TODAY).ok).toBe(true);
	});

	it('valida la data e rifiuta le date future', () => {
		const result = parseImport(
			json([
				passedRow({ date: undefined }),
				passedRow({ date: '2025-02-30' }),
				passedRow({ date: '2025-07-01' })
			]),
			TODAY
		);
		expect(errorKeys(result)).toEqual([
			'1:import.errors.dateInvalid',
			'2:import.errors.dateInvalid',
			'3:import.errors.dateFuture'
		]);
	});

	it('distingue il voto mancante da quello non valido', () => {
		const result = parseImport(
			json([
				{ name: 'A', cfu: 6, date: '2025-01-01' },
				passedRow({ grade: 0 }),
				passedRow({ grade: '28' }),
				passedRow({ grade: 32 })
			]),
			TODAY
		);
		expect(errorKeys(result)).toEqual([
			'1:import.errors.gradeMissing',
			'2:import.errors.gradeInvalid',
			'3:import.errors.gradeInvalid',
			'4:import.errors.gradeInvalid'
		]);
	});

	it('ammette il rifiuto solo con un voto sufficiente', () => {
		const result = parseImport(
			json([
				passedRow({ grade: 17, rejected: true }),
				passedRow({ grade: null, rejected: true }),
				passedRow({ rejected: 'si' }),
				passedRow({ grade: 'x', rejected: true })
			]),
			TODAY
		);
		expect(errorKeys(result)).toEqual([
			'1:import.errors.rejectedInsufficient',
			'2:import.errors.rejectedInsufficient',
			'3:import.errors.rejectedInvalid',
			// voto gia' segnalato come non valido: niente errore aggiuntivo sul rifiuto
			'4:import.errors.gradeInvalid'
		]);
	});

	it('valida docente, difficolta e note', () => {
		const result = parseImport(
			json([
				passedRow({ teacher: 'x'.repeat(151) }),
				passedRow({ teacher: 3 }),
				passedRow({ difficulty: 'impossible' }),
				passedRow({ notes: 'x'.repeat(256) }),
				passedRow({ notes: ['a'] })
			]),
			TODAY
		);
		expect(errorKeys(result)).toEqual([
			'1:import.errors.teacherInvalid',
			'2:import.errors.teacherInvalid',
			'3:import.errors.difficultyInvalid',
			'4:import.errors.notesInvalid',
			'5:import.errors.notesInvalid'
		]);
		if (!result.ok) {
			expect(result.errors[0].params).toEqual({ max: 150 });
			expect(result.errors[3].params).toEqual({ max: 255 });
		}
	});

	it('raccoglie tutti gli errori di una riga e scarta il risultato', () => {
		const result = parseImport(json([passedRow(), { name: '', cfu: 99, grade: 40 }]), TODAY);
		expect(result.ok).toBe(false);
		expect(errorKeys(result)).toEqual([
			'2:import.errors.nameRequired',
			'2:import.errors.cfuInvalid',
			'2:import.errors.dateInvalid',
			'2:import.errors.gradeInvalid'
		]);
	});
});

describe('parsePlannedImport', () => {
	it('legge le righe valide, con data e campi facoltativi', () => {
		const result = parsePlannedImport(
			json([
				plannedRow({ date: '2030-01-28', teacher: ' Lucia Bianchi ', difficulty: 'easy' }),
				plannedRow({ name: 'Sistemi operativi', cfu: 12, date: null }),
				plannedRow({ name: 'Inglese', cfu: 3 })
			])
		);
		expect(result).toEqual({
			ok: true,
			entries: [
				{
					row: 1,
					name: 'Basi di dati',
					cfu: 9,
					date: '2030-01-28',
					teacher: 'Lucia Bianchi',
					difficulty: 'easy'
				},
				{
					row: 2,
					name: 'Sistemi operativi',
					cfu: 12,
					date: null,
					teacher: null,
					difficulty: null
				},
				{ row: 3, name: 'Inglese', cfu: 3, date: null, teacher: null, difficulty: null }
			]
		});
	});

	it('ammette date passate e future, ma non date non valide', () => {
		const result = parsePlannedImport(
			json([
				plannedRow({ name: 'A', date: '2020-01-01' }),
				plannedRow({ name: 'B', date: '2099-12-31' }),
				plannedRow({ name: 'C', date: '2025-13-01' }),
				plannedRow({ name: 'D', date: '' }),
				plannedRow({ name: 'E', date: 20250101 })
			])
		);
		expect(errorKeys(result)).toEqual([
			'3:import.errors.dateInvalid',
			'4:import.errors.dateInvalid',
			'5:import.errors.dateInvalid'
		]);
	});

	it('ignora il voto e gli altri campi degli esami sostenuti', () => {
		const result = parsePlannedImport(json([plannedRow({ grade: 'x', rejected: 1, notes: 5 })]));
		expect(result.ok).toBe(true);
	});

	it('segnala lo stesso esame ripetuto, senza distinguere maiuscole e accenti', () => {
		const result = parsePlannedImport(
			json([
				plannedRow({ name: 'Probabilità' }),
				plannedRow({ name: 'Fisica' }),
				plannedRow({ name: '  PROBABILITA ' }),
				plannedRow({ name: 'probabilità' })
			])
		);
		expect(result).toEqual({
			ok: false,
			errors: [
				{ row: 3, key: 'import.errors.duplicateRow', params: { other: 1 } },
				{ row: 4, key: 'import.errors.duplicateRow', params: { other: 1 } }
			]
		});
	});

	it('non considera doppioni esami con lo stesso nome ma CFU diversi', () => {
		const result = parsePlannedImport(json([plannedRow({ cfu: 6 }), plannedRow({ cfu: 9 })]));
		expect(result.ok).toBe(true);
	});

	it('non cerca doppioni sulle righe con nome o CFU non validi', () => {
		const result = parsePlannedImport(
			json([plannedRow({ cfu: 0 }), plannedRow({ cfu: 0 }), plannedRow({ name: '' })])
		);
		expect(errorKeys(result)).toEqual([
			'1:import.errors.cfuInvalid',
			'2:import.errors.cfuInvalid',
			'3:import.errors.nameRequired'
		]);
	});

	it('valida docente e difficolta', () => {
		const result = parsePlannedImport(
			json([
				plannedRow({ name: 'A', teacher: 'x'.repeat(151) }),
				plannedRow({ name: 'B', difficulty: 'Medium' })
			])
		);
		expect(errorKeys(result)).toEqual([
			'1:import.errors.teacherInvalid',
			'2:import.errors.difficultyInvalid'
		]);
	});
});
