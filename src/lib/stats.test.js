import { describe, it, expect } from 'vitest';
import {
	GRADE_BANDS,
	computeAttemptStats,
	computeAverages,
	computeStats,
	computeSummary,
	computeTrend,
	passedExams
} from '#lib/stats.js';

/** @typedef {import('#lib/server/exams.js').TranscriptExam} TranscriptExam */

let nextId = 1;

/**
 * Esame del libretto per i test: `attempts` come coppie [data, voto, rifiutato?].
 * @param {string} name
 * @param {number} cfu
 * @param {[string, number | null, boolean?][]} attempts
 * @returns {TranscriptExam}
 */
function exam(name, cfu, attempts = []) {
	const id = nextId++;
	const list = attempts.map(([date, grade, rejected = false], i) => ({
		id: id * 100 + i,
		userExamId: id,
		examId: id,
		date,
		grade,
		rejected,
		notes: null
	}));
	const pass = list.find((a) => a.grade !== null && a.grade >= 18 && !a.rejected);
	return {
		userExamId: id,
		examId: id,
		name,
		cfu,
		plannedDate: null,
		teacher: null,
		difficulty: null,
		status: pass ? 'passed' : list.length > 0 ? 'failed' : 'pending',
		passed: pass ? { date: pass.date, grade: /** @type {number} */ (pass.grade) } : null,
		attempts: list
	};
}

/**
 * @param {string} name
 * @param {number} cfu
 * @param {string} date
 * @param {number} grade
 */
const passed = (name, cfu, date, grade) => ({ name, cfu, date, grade });

describe('passedExams', () => {
	it('tiene solo i superati, in ordine di data e poi di nome', () => {
		const list = passedExams([
			exam('Fisica', 6, [['2025-03-01', 25]]),
			exam('Chimica', 6, [['2025-01-10', 15]]),
			exam('Analisi', 12, [['2025-03-01', 28]]),
			exam('Algebra', 6, [['2025-02-01', 30]])
		]);
		expect(list.map((e) => e.name)).toEqual(['Algebra', 'Analisi', 'Fisica']);
		expect(list[0]).toEqual({ name: 'Algebra', cfu: 6, date: '2025-02-01', grade: 30 });
	});

	it('restituisce un elenco vuoto senza esami', () => {
		expect(passedExams([])).toEqual([]);
	});
});

describe('computeAverages', () => {
	it('restituisce null senza esami superati', () => {
		expect(computeAverages([])).toBeNull();
	});

	it('calcola media aritmetica e ponderata sui CFU', () => {
		const result = computeAverages([
			passed('A', 12, '2025-01-01', 30),
			passed('B', 6, '2025-02-01', 18)
		]);
		expect(result?.arithmetic).toBe(24);
		// (30*12 + 18*6) / 18 = 26
		expect(result?.weighted).toBe(26);
	});

	it('conta il 30 e lode come 31', () => {
		const result = computeAverages([
			passed('A', 6, '2025-01-01', 31),
			passed('B', 6, '2025-02-01', 29)
		]);
		expect(result?.arithmetic).toBe(30);
		expect(result?.weighted).toBe(30);
	});

	it('calcola la base di laurea come ponderata * 110 / 30 a un decimale', () => {
		const result = computeAverages([
			passed('A', 9, '2025-01-01', 27),
			passed('B', 6, '2025-02-01', 25)
		]);
		// ponderata = (243 + 150) / 15 = 26.2 -> 26.2 * 110 / 30 = 96.0666...
		expect(result?.weighted).toBeCloseTo(26.2, 10);
		expect(result?.graduationBase).toBe(96.1);
	});

	it('con un solo esame le medie coincidono con il voto', () => {
		const result = computeAverages([passed('A', 6, '2025-01-01', 30)]);
		expect(result).toEqual({ arithmetic: 30, weighted: 30, graduationBase: 110 });
	});
});

describe('computeSummary', () => {
	it('riepiloga esami, CFU, voti estremi, lodi e fasce', () => {
		const exams = [
			exam('A', 12, [['2025-01-01', 31]]),
			exam('B', 6, [['2025-02-01', 18]]),
			exam('C', 9, [['2025-03-01', 27]]),
			exam('D', 6, [['2025-04-01', 12]]),
			exam('E', 6)
		];
		const summary = computeSummary(exams, passedExams(exams), 180);
		expect(summary).toMatchObject({
			passed: 3,
			toTake: 2,
			earnedCfu: 27,
			totalCfu: 180,
			highest: 31,
			lowest: 18,
			lodes: 1
		});
		expect(summary.distribution).toEqual([
			{ min: 18, max: 20, count: 1 },
			{ min: 21, max: 23, count: 0 },
			{ min: 24, max: 26, count: 0 },
			{ min: 27, max: 29, count: 1 },
			{ min: 30, max: 30, count: 0 },
			{ min: 31, max: 31, count: 1 }
		]);
	});

	it('distingue il 30 dal 30 e lode nelle fasce', () => {
		const exams = [exam('A', 6, [['2025-01-01', 30]])];
		const summary = computeSummary(exams, passedExams(exams), null);
		expect(summary.lodes).toBe(0);
		expect(summary.distribution.at(-2)?.count).toBe(1);
		expect(summary.distribution.at(-1)?.count).toBe(0);
	});

	it('gestisce il libretto vuoto e i CFU totali non indicati', () => {
		const summary = computeSummary([], [], null);
		expect(summary).toMatchObject({
			passed: 0,
			toTake: 0,
			earnedCfu: 0,
			totalCfu: null,
			highest: null,
			lowest: null,
			lodes: 0
		});
		expect(summary.distribution).toHaveLength(GRADE_BANDS.length);
		expect(summary.distribution.every((band) => band.count === 0)).toBe(true);
	});

	it('tratta 0 CFU totali come non indicati', () => {
		expect(computeSummary([], [], 0).totalCfu).toBeNull();
	});
});

describe('computeAttemptStats', () => {
	it('conta gli esiti di tutti i tentativi', () => {
		const stats = computeAttemptStats([
			exam('A', 6, [
				['2025-01-01', null],
				['2025-02-01', 15],
				['2025-03-01', 24, true],
				['2025-04-01', 28]
			]),
			exam('B', 6, [['2025-01-10', 30]]),
			exam('C', 6, [['2025-01-20', 10]])
		]);
		expect(stats).toEqual({
			total: 6,
			passed: 2,
			withdrawn: 1,
			failed: 2,
			rejected: 1,
			firstTry: 1,
			firstTryRate: 0.5
		});
	});

	it('restituisce null come quota al primo tentativo senza esami superati', () => {
		const stats = computeAttemptStats([exam('A', 6, [['2025-01-01', 12]]), exam('B', 6)]);
		expect(stats.firstTry).toBe(0);
		expect(stats.firstTryRate).toBeNull();
	});

	it('gestisce il libretto vuoto', () => {
		expect(computeAttemptStats([])).toEqual({
			total: 0,
			passed: 0,
			withdrawn: 0,
			failed: 0,
			rejected: 0,
			firstTry: 0,
			firstTryRate: null
		});
	});
});

describe('computeTrend', () => {
	it('aggiunge a ogni esame la media ponderata cumulativa', () => {
		const trend = computeTrend([
			passed('A', 6, '2025-01-01', 24),
			passed('B', 12, '2025-02-01', 30),
			passed('C', 6, '2025-03-01', 31)
		]);
		expect(trend.map((p) => p.cumulativeWeighted)).toEqual([24, 28, (144 + 360 + 186) / 24]);
		expect(trend[1]).toMatchObject({ name: 'B', cfu: 12, date: '2025-02-01', grade: 30 });
	});

	it('restituisce un elenco vuoto senza esami superati', () => {
		expect(computeTrend([])).toEqual([]);
	});
});

describe('computeStats', () => {
	it('mette insieme le statistiche partendo dal libretto', () => {
		const exams = [
			exam('Fisica', 6, [
				['2025-02-01', 15],
				['2025-06-01', 24]
			]),
			exam('Analisi', 12, [['2025-01-15', 30]]),
			exam('Chimica', 6)
		];
		const stats = computeStats(exams, 180);
		expect(stats.averages?.arithmetic).toBe(27);
		expect(stats.averages?.weighted).toBe(28);
		expect(stats.averages?.graduationBase).toBe(102.7);
		expect(stats.summary).toMatchObject({ passed: 2, toTake: 1, earnedCfu: 18, totalCfu: 180 });
		expect(stats.attempts).toMatchObject({ total: 3, passed: 2, failed: 1, firstTry: 1 });
		expect(stats.attempts.firstTryRate).toBe(0.5);
		expect(stats.trend.map((p) => p.name)).toEqual(['Analisi', 'Fisica']);
		expect(stats.trend.at(-1)?.cumulativeWeighted).toBe(28);
	});

	it('con il libretto vuoto non ha medie ne andamento', () => {
		const stats = computeStats([], null);
		expect(stats.averages).toBeNull();
		expect(stats.trend).toEqual([]);
		expect(stats.summary.passed).toBe(0);
		expect(stats.attempts.firstTryRate).toBeNull();
	});
});
