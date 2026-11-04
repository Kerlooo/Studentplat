import { describe, it, expect } from 'vitest';
import {
	WEEKDAY_SAMPLES,
	formatDate,
	formatMonth,
	isIsoDate,
	isoToUtcDate,
	monthWeeks,
	parseMonth,
	shiftMonth
} from '#lib/calendar.js';

describe('formatMonth e formatDate', () => {
	it('aggiungono gli zeri iniziali', () => {
		expect(formatMonth({ year: 2025, month: 3 })).toBe('2025-03');
		expect(formatMonth({ year: 2025, month: 12 })).toBe('2025-12');
		expect(formatDate(2025, 1, 5)).toBe('2025-01-05');
	});
});

describe('parseMonth', () => {
	it('legge un mese valido', () => {
		expect(parseMonth('2025-01')).toEqual({ year: 2025, month: 1 });
		expect(parseMonth('2100-12')).toEqual({ year: 2100, month: 12 });
		expect(parseMonth('1970-01')).toEqual({ year: 1970, month: 1 });
	});

	it('restituisce null per valori non validi o fuori intervallo', () => {
		for (const value of [
			null,
			undefined,
			'',
			'2025-1',
			'2025-13',
			'2025-00',
			'1969-12',
			'2101-01',
			'2025-01-01',
			'abcd-ef'
		])
			expect(parseMonth(value)).toBeNull();
	});
});

describe('isIsoDate', () => {
	it('accetta date reali, anche il 29 febbraio degli anni bisestili', () => {
		expect(isIsoDate('2025-04-30')).toBe(true);
		expect(isIsoDate('2024-02-29')).toBe(true);
		expect(isIsoDate('2000-02-29')).toBe(true);
	});

	it('rifiuta date inesistenti, formati diversi e non stringhe', () => {
		for (const value of [
			'2025-04-31',
			'2025-02-29',
			'1900-02-29',
			'2025-00-10',
			'2025-13-01',
			'2025-01-00',
			'2025-1-1',
			'2025/01/01',
			'1969-12-31',
			'2101-01-01',
			'',
			20250101,
			null,
			undefined
		])
			expect(isIsoDate(value)).toBe(false);
	});
});

describe('isoToUtcDate', () => {
	it('crea la data a mezzanotte UTC', () => {
		expect(isoToUtcDate('2025-03-30').toISOString()).toBe('2025-03-30T00:00:00.000Z');
	});
});

describe('shiftMonth', () => {
	it('sposta in avanti e indietro attraversando l’anno', () => {
		expect(shiftMonth({ year: 2025, month: 12 }, 1)).toEqual({ year: 2026, month: 1 });
		expect(shiftMonth({ year: 2025, month: 1 }, -1)).toEqual({ year: 2024, month: 12 });
		expect(shiftMonth({ year: 2025, month: 6 }, 0)).toEqual({ year: 2025, month: 6 });
		expect(shiftMonth({ year: 2025, month: 3 }, -15)).toEqual({ year: 2023, month: 12 });
		expect(shiftMonth({ year: 2025, month: 3 }, 25)).toEqual({ year: 2027, month: 4 });
	});
});

describe('monthWeeks', () => {
	it('divide il mese in settimane da lunedi a domenica', () => {
		// settembre 2025 inizia di lunedi e ha 30 giorni
		const weeks = monthWeeks({ year: 2025, month: 9 });
		expect(weeks).toHaveLength(5);
		expect(weeks[0][0]).toBe('2025-09-01');
		expect(weeks[4]).toEqual(['2025-09-29', '2025-09-30', null, null, null, null, null]);
	});

	it('lascia vuote le caselle prima del primo giorno', () => {
		// giugno 2025 inizia di domenica
		const weeks = monthWeeks({ year: 2025, month: 6 });
		expect(weeks[0]).toEqual([null, null, null, null, null, null, '2025-06-01']);
		expect(weeks).toHaveLength(6);
		expect(weeks.flat().filter(Boolean)).toHaveLength(30);
	});

	it('gestisce febbraio degli anni bisestili', () => {
		// febbraio 2021 inizia di lunedi e ha 28 giorni: esattamente 4 settimane
		expect(monthWeeks({ year: 2021, month: 2 })).toHaveLength(4);
		expect(monthWeeks({ year: 2024, month: 2 }).flat().filter(Boolean).at(-1)).toBe('2024-02-29');
	});

	it('ha sempre righe da 7 caselle', () => {
		for (let month = 1; month <= 12; month++)
			for (const week of monthWeeks({ year: 2025, month })) expect(week).toHaveLength(7);
	});
});

describe('WEEKDAY_SAMPLES', () => {
	it('copre una settimana da lunedi a domenica', () => {
		expect(WEEKDAY_SAMPLES.map((d) => d.getUTCDay())).toEqual([1, 2, 3, 4, 5, 6, 0]);
	});
});
