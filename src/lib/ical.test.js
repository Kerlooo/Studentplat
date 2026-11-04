import { describe, it, expect } from 'vitest';
import { LINE_MAX_OCTETS, buildCalendar, escapeText, foldLine, icalDateTime } from '#lib/ical.js';

const encoder = new TextEncoder();
/** @param {string} text */
const octets = (text) => encoder.encode(text).length;

/**
 * Riunisce le righe spezzate (RFC 5545, 3.1: CRLF seguito da uno spazio).
 * @param {string} text
 */
const unfold = (text) => text.replace(/\r\n /g, '');

describe('escapeText', () => {
	it('fa l’escape di barra rovesciata, punto e virgola, virgola e a capo', () => {
		expect(escapeText('a\\b;c,d')).toBe('a\\\\b\\;c\\,d');
		expect(escapeText('riga 1\nriga 2\r\nriga 3\rriga 4')).toBe(
			'riga 1\\nriga 2\\nriga 3\\nriga 4'
		);
	});

	it('lascia invariati i due punti e gli accenti', () => {
		expect(escapeText('Docente: Niccolò')).toBe('Docente: Niccolò');
	});
});

describe('foldLine', () => {
	it('non tocca le righe corte', () => {
		const line = `SUMMARY:${'a'.repeat(LINE_MAX_OCTETS - 8)}`;
		expect(octets(line)).toBe(LINE_MAX_OCTETS);
		expect(foldLine(line)).toBe(line);
	});

	it('spezza a 75 ottetti con continuazioni che iniziano con uno spazio', () => {
		const line = `DESCRIPTION:${'x'.repeat(200)}`;
		const folded = foldLine(line);
		const parts = folded.split('\r\n');
		expect(parts.length).toBeGreaterThan(1);
		for (const part of parts) expect(octets(part)).toBeLessThanOrEqual(LINE_MAX_OCTETS);
		expect(octets(parts[0])).toBe(LINE_MAX_OCTETS);
		for (const part of parts.slice(1)) expect(part.startsWith(' ')).toBe(true);
		expect(unfold(folded)).toBe(line);
	});

	it('non divide i caratteri multibyte', () => {
		// "è" occupa 2 ottetti, "€" 3: con l'offset il confine cade a meta' di un carattere
		for (const prefix of ['SUMMARY:', 'SUMMARY:a', 'SUMMARY:ab']) {
			const line = `${prefix}${'è€'.repeat(40)}`;
			const folded = foldLine(line);
			for (const part of folded.split('\r\n')) {
				expect(octets(part)).toBeLessThanOrEqual(LINE_MAX_OCTETS);
				expect(part).not.toContain('�');
				// ogni pezzo e' UTF-8 valido da solo
				expect(new TextDecoder('utf-8', { fatal: true }).decode(encoder.encode(part))).toBe(part);
			}
			expect(unfold(folded)).toBe(line);
		}
	});
});

describe('buildCalendar', () => {
	const now = new Date('2026-11-04T09:05:07.123Z');
	const text = buildCalendar({
		prodId: '-//Studentplat//Appelli//IT',
		name: 'Studentplat, appelli',
		now,
		events: [
			{
				uid: 'user-exam-7@studentplat',
				date: '2026-12-31',
				summary: 'Analisi matematica I (12 CFU)',
				description: 'Docente: Mario Rossi\nDifficoltà: Difficile'
			},
			{ uid: 'user-exam-8@studentplat', date: '2027-02-28', summary: 'Fisica; laboratorio (6 CFU)' }
		]
	});
	const lines = unfold(text).split('\r\n');

	it('usa CRLF e termina con CRLF, senza a capo isolati', () => {
		expect(text.endsWith('\r\n')).toBe(true);
		expect(text.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
		for (const line of text.split('\r\n')) expect(octets(line)).toBeLessThanOrEqual(75);
	});

	it('ha l’intestazione del calendario', () => {
		expect(lines.slice(0, 6)).toEqual([
			'BEGIN:VCALENDAR',
			'VERSION:2.0',
			'PRODID:-//Studentplat//Appelli//IT',
			'CALSCALE:GREGORIAN',
			'METHOD:PUBLISH',
			'X-WR-CALNAME:Studentplat\\, appelli'
		]);
		expect(lines.at(-2)).toBe('END:VCALENDAR');
		expect(lines.at(-1)).toBe('');
	});

	it('crea eventi di un giorno intero con DTEND al giorno dopo', () => {
		expect(lines.filter((l) => l === 'BEGIN:VEVENT')).toHaveLength(2);
		expect(lines.filter((l) => l === 'END:VEVENT')).toHaveLength(2);
		expect(lines).toContain('UID:user-exam-7@studentplat');
		expect(lines).toContain('DTSTART;VALUE=DATE:20261231');
		expect(lines).toContain('DTEND;VALUE=DATE:20270101');
		expect(lines).toContain('DTSTART;VALUE=DATE:20270228');
		expect(lines).toContain('DTEND;VALUE=DATE:20270301');
		expect(lines.filter((l) => l === 'DTSTAMP:20261104T090507Z')).toHaveLength(2);
	});

	it('fa l’escape di titolo e descrizione e omette la descrizione vuota', () => {
		expect(lines).toContain('SUMMARY:Fisica\\; laboratorio (6 CFU)');
		expect(lines).toContain('DESCRIPTION:Docente: Mario Rossi\\nDifficoltà: Difficile');
		expect(lines.filter((l) => l.startsWith('DESCRIPTION:'))).toHaveLength(1);
	});

	it('senza eventi resta un calendario valido', () => {
		const empty = buildCalendar({ prodId: 'x', name: 'y', now, events: [] });
		expect(empty).toBe(
			'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:x\r\nCALSCALE:GREGORIAN\r\nMETHOD:PUBLISH\r\nX-WR-CALNAME:y\r\nEND:VCALENDAR\r\n'
		);
	});
});

describe('icalDateTime', () => {
	it('formatta in UTC senza millisecondi', () => {
		expect(icalDateTime(new Date('2026-01-02T03:04:05.678Z'))).toBe('20260102T030405Z');
	});
});
