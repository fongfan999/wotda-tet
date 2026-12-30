import { tetDay, type Words } from './text.ts'

/** Up to this age it counts. Nobody knows, and the page says so. */
export const TO = 85
export const tetsLeft = (age: number): number => Math.max(0, TO - age)
/** From the evening of the 29th to the morning of the fifth. */
export const EACH = 5

/** An appointment for the calendar of the phone: go home. With a reminder while there are still tickets. */
export function appointment(t: Words, now: Date): File {
  // This one is about to begin, or has begun: it is about the next.
  const next = tetDay(-5, now) <= now ? new Date(now.getTime() + 60 * 86_400_000) : now
  const day = (n: number): string => tetDay(n, next).toISOString().slice(0, 10).replaceAll('-', '')
  const fold = (words: string): string => words.replaceAll('\\', '\\\\').replaceAll(',', '\\,').replaceAll(';', '\\;').replaceAll('\n', '\\n')
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Home for Tet//VI', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${day(0)}@home-for-tet`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART;VALUE=DATE:${day(-3)}`, `DTEND;VALUE=DATE:${day(5)}`, `SUMMARY:${fold(t.count.event)}`, `DESCRIPTION:${fold(t.count.after)}`, 'TRANSP:OPAQUE',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${fold(t.count.tickets)}`, 'TRIGGER:-P45D', 'END:VALARM',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${fold(t.count.event)}`, 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '',
  ]
  return new File([lines.join('\r\n')], 've-que-an-tet.ics', { type: 'text/calendar' })
}
