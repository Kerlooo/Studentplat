import { describe, it, expect } from 'vitest';
import { examSearchKey, normalizeExamName } from '#lib/exam-rules.js';

describe('normalizeExamName', () => {
	it('toglie gli spazi ai bordi e riduce quelli multipli', () => {
		expect(normalizeExamName('  Analisi   matematica\tI \n')).toBe('Analisi matematica I');
		expect(normalizeExamName('   ')).toBe('');
	});
});

describe('examSearchKey', () => {
	it('ignora maiuscole, accenti e spazi superflui', () => {
		expect(examSearchKey('  Probabilità   e Statistica ')).toBe('probabilita e statistica');
		expect(examSearchKey('ÉCONOMIE')).toBe(examSearchKey('economie'));
	});

	it('distingue nomi diversi', () => {
		expect(examSearchKey('Analisi I')).not.toBe(examSearchKey('Analisi II'));
	});
});
