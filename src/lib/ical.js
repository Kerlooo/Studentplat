/**
 * Generazione di un calendario iCalendar (RFC 5545) con eventi di un giorno intero.
 * Funzioni pure: righe chiuse da CRLF, testo con escape di `\ ; ,` e degli a capo,
 * righe piu' lunghe di 75 ottetti spezzate senza dividere i caratteri UTF-8.
 */
import { isoToUtcDate } from './calendar.js';

const CRLF = '\r\n';
/** Lunghezza massima di una riga in ottetti, CRLF escluso (RFC 5545, 3.1). */
export const LINE_MAX_OCTETS = 75;

const encoder = new TextEncoder();

/**
 * @typedef {{
 * 	uid: string,
 * 	date: string,
 * 	summary: string,
 * 	description?: string | null,
 * }} IcalEvent date: `YYYY-MM-DD`, evento di un giorno intero
 */

/**
 * @typedef {{
 * 	prodId: string,
 * 	name: string,
 * 	events: IcalEvent[],
 * 	now: Date,
 * }} IcalCalendar now: istante della generazione (DTSTAMP)
 */

/**
 * Escape di un valore TEXT (RFC 5545, 3.3.11).
 * @param {string} text
 */
export function escapeText(text) {
	return text
		.replace(/\\/g, '\\\\')
		.replace(/;/g, '\\;')
		.replace(/,/g, '\\,')
		.replace(/\r\n|\r|\n/g, '\\n');
}

/**
 * Spezza una riga logica in righe da al massimo 75 ottetti; le righe di continuazione
 * iniziano con uno spazio, che conta nei 75. Si avanza per code point, quindi un
 * carattere multibyte non viene mai diviso.
 * @param {string} line
 */
export function foldLine(line) {
	if (encoder.encode(line).length <= LINE_MAX_OCTETS) return line;
	/** @type {string[]} */
	const parts = [];
	let current = '';
	let size = 0;
	for (const char of line) {
		const bytes = encoder.encode(char).length;
		// la prima riga ha 75 ottetti, le successive 74 piu' lo spazio iniziale
		const limit = parts.length === 0 ? LINE_MAX_OCTETS : LINE_MAX_OCTETS - 1;
		if (size + bytes > limit) {
			parts.push(current);
			current = '';
			size = 0;
		}
		current += char;
		size += bytes;
	}
	parts.push(current);
	return parts.join(`${CRLF} `);
}

/**
 * Data `YYYY-MM-DD` nel formato DATE di iCalendar (`YYYYMMDD`).
 * @param {string} iso
 */
const icalDate = (iso) => iso.replaceAll('-', '');

/**
 * Giorno successivo, `YYYYMMDD` (DTEND di un evento di un giorno e' esclusivo).
 * @param {string} iso
 */
function nextDay(iso) {
	const date = isoToUtcDate(iso);
	date.setUTCDate(date.getUTCDate() + 1);
	return date.toISOString().slice(0, 10).replaceAll('-', '');
}

/**
 * Istante in UTC nel formato DATE-TIME (`YYYYMMDDTHHMMSSZ`).
 * @param {Date} date
 */
export const icalDateTime = (date) =>
	date
		.toISOString()
		.replace(/\.\d{3}Z$/, 'Z')
		.replace(/[-:]/g, '');

/**
 * Testo completo del calendario, pronto da scaricare come `text/calendar`.
 * @param {IcalCalendar} calendar
 */
export function buildCalendar({ prodId, name, events, now }) {
	const stamp = icalDateTime(now);
	const lines = [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		`PRODID:${prodId}`,
		'CALSCALE:GREGORIAN',
		'METHOD:PUBLISH',
		`X-WR-CALNAME:${escapeText(name)}`
	];
	for (const event of events) {
		lines.push(
			'BEGIN:VEVENT',
			`UID:${event.uid}`,
			`DTSTAMP:${stamp}`,
			`DTSTART;VALUE=DATE:${icalDate(event.date)}`,
			`DTEND;VALUE=DATE:${nextDay(event.date)}`,
			`SUMMARY:${escapeText(event.summary)}`
		);
		if (event.description) lines.push(`DESCRIPTION:${escapeText(event.description)}`);
		lines.push('TRANSP:TRANSPARENT', 'END:VEVENT');
	}
	lines.push('END:VCALENDAR');
	return lines.map(foldLine).join(CRLF) + CRLF;
}
