import { describe, it, expect } from 'vitest';
import {
	GRADE_LODE,
	GRADE_OPTIONS,
	attemptOutcome,
	examStatus,
	formatGrade,
	isPassing,
	isSufficient,
	isValidGrade,
	parseGradeField,
	parseGradeJson,
	passingAttempt
} from '#lib/grade-rules.js';

describe('GRADE_OPTIONS', () => {
	it('va dal 30 e lode all’1', () => {
		expect(GRADE_OPTIONS).toHaveLength(31);
		expect(GRADE_OPTIONS[0]).toBe(GRADE_LODE);
		expect(GRADE_OPTIONS.at(-1)).toBe(1);
	});
});

describe('isValidGrade', () => {
	it('accetta interi da 1 a 31 e null', () => {
		for (const grade of [1, 17, 18, 30, 31, null]) expect(isValidGrade(grade)).toBe(true);
	});

	it('rifiuta valori fuori intervallo, decimali e non numeri', () => {
		for (const grade of [0, 32, -1, 27.5, '28', undefined, NaN, Infinity])
			expect(isValidGrade(grade)).toBe(false);
	});
});

describe('isSufficient e isPassing', () => {
	it('considera sufficiente da 18 in su', () => {
		expect(isSufficient(17)).toBe(false);
		expect(isSufficient(18)).toBe(true);
		expect(isSufficient(31)).toBe(true);
		expect(isSufficient(null)).toBe(false);
	});

	it('un voto rifiutato non supera l’esame', () => {
		expect(isPassing({ grade: 25, rejected: false })).toBe(true);
		expect(isPassing({ grade: 25, rejected: true })).toBe(false);
		expect(isPassing({ grade: 15, rejected: false })).toBe(false);
		expect(isPassing({ grade: null, rejected: false })).toBe(false);
	});
});

describe('attemptOutcome', () => {
	it('classifica i tentativi', () => {
		expect(attemptOutcome({ grade: null, rejected: false })).toBe('withdrawn');
		expect(attemptOutcome({ grade: 17, rejected: false })).toBe('failed');
		expect(attemptOutcome({ grade: 17, rejected: true })).toBe('failed');
		expect(attemptOutcome({ grade: 24, rejected: true })).toBe('rejected');
		expect(attemptOutcome({ grade: 31, rejected: false })).toBe('passed');
	});
});

describe('parseGradeField', () => {
	it('legge i voti numerici', () => {
		expect(parseGradeField('18')).toBe(18);
		expect(parseGradeField(' 1 ')).toBe(1);
		expect(parseGradeField('31')).toBe(31);
		expect(parseGradeField('07')).toBe(7);
	});

	it('legge 30L in maiuscolo o minuscolo come 31', () => {
		expect(parseGradeField('30L')).toBe(GRADE_LODE);
		expect(parseGradeField('30l')).toBe(GRADE_LODE);
	});

	it('legge "absent" come null', () => {
		expect(parseGradeField('absent')).toBeNull();
		expect(parseGradeField(' absent ')).toBeNull();
	});

	it('restituisce undefined per i valori non validi', () => {
		for (const value of ['', '0', '32', '100', '27.5', '-3', 'abc', '30 L', 'Absent'])
			expect(parseGradeField(value)).toBeUndefined();
	});
});

describe('parseGradeJson', () => {
	it('accetta interi validi, null e la stringa 30L', () => {
		expect(parseGradeJson(28)).toBe(28);
		expect(parseGradeJson(31)).toBe(31);
		expect(parseGradeJson(null)).toBeNull();
		expect(parseGradeJson('30L')).toBe(GRADE_LODE);
		expect(parseGradeJson(' 30l ')).toBe(GRADE_LODE);
	});

	it('rifiuta stringhe numeriche, decimali e valori fuori intervallo', () => {
		for (const value of ['28', '30', 'lode', 0, 32, 27.5, undefined, true, {}])
			expect(parseGradeJson(value)).toBeUndefined();
	});
});

describe('formatGrade', () => {
	it('mostra il numero, l’etichetta della lode o null', () => {
		expect(formatGrade(27, '30L')).toBe('27');
		expect(formatGrade(31, '30L')).toBe('30L');
		expect(formatGrade(null, '30L')).toBeNull();
	});
});

describe('passingAttempt ed examStatus', () => {
	it('trova il tentativo che supera l’esame', () => {
		const attempts = [
			{ grade: 15, rejected: false },
			{ grade: 26, rejected: true },
			{ grade: 28, rejected: false }
		];
		expect(passingAttempt(attempts)).toBe(attempts[2]);
		expect(passingAttempt(attempts.slice(0, 2))).toBeNull();
		expect(passingAttempt([])).toBeNull();
	});

	it('ricava lo stato dell’esame dai tentativi', () => {
		expect(examStatus([])).toBe('pending');
		expect(examStatus([{ grade: null, rejected: false }])).toBe('failed');
		expect(examStatus([{ grade: 24, rejected: true }])).toBe('failed');
		expect(
			examStatus([
				{ grade: 12, rejected: false },
				{ grade: 30, rejected: false }
			])
		).toBe('passed');
	});
});
