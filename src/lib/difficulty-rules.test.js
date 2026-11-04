import { describe, it, expect } from 'vitest';
import { DIFFICULTIES, isDifficulty, parseDifficulty } from '#lib/difficulty-rules.js';

describe('isDifficulty', () => {
	it('riconosce solo i valori ammessi', () => {
		for (const value of DIFFICULTIES) expect(isDifficulty(value)).toBe(true);
		for (const value of ['', 'Easy', 'hardest', null, undefined, 1])
			expect(isDifficulty(value)).toBe(false);
	});
});

describe('parseDifficulty', () => {
	it('restituisce null per un valore vuoto o assente', () => {
		expect(parseDifficulty(undefined)).toBeNull();
		expect(parseDifficulty(null)).toBeNull();
		expect(parseDifficulty('')).toBeNull();
		expect(parseDifficulty('   ')).toBeNull();
	});

	it('restituisce la difficolta per un valore valido, anche con spazi ai bordi', () => {
		expect(parseDifficulty('easy')).toBe('easy');
		expect(parseDifficulty('medium')).toBe('medium');
		expect(parseDifficulty(' hard ')).toBe('hard');
	});

	it('restituisce undefined per un valore non valido', () => {
		for (const value of ['HARD', 'facile', 'very hard', 0, 1, true, {}, []])
			expect(parseDifficulty(value)).toBeUndefined();
	});
});
