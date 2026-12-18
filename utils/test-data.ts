import type { BookingDates, BookingRequest, ContactMessage } from './types';

/**
 * Test data builders.
 *
 * The demo site is public and shared, so data must be unique per run:
 *  - guest names get a random suffix (so we can find *our* booking later);
 *  - booking dates are random and years in the future (so two runs, or two
 *    people, rarely ask for the same room on the same nights — that returns 409).
 *
 * Builders give a valid object by default; tests override only what they care about:
 *   new BookingBuilder().withRoom(2).withFirstname('Al').build()
 */

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

export function randomLetters(length: number): string {
  return Array.from({ length }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** ISO date (YYYY-MM-DD) in UTC, so results don't shift with the machine's timezone. */
export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Random stay of `nights` nights starting 2–10 years from now.
 * ~2900 possible start days makes collisions with other runs unlikely.
 */
export function randomFutureDates(nights = 2): BookingDates {
  const dayMs = 24 * 60 * 60 * 1000;
  const offsetDays = 365 * 2 + Math.floor(Math.random() * 365 * 8);
  const checkin = new Date(Date.now() + offsetDays * dayMs);
  const checkout = new Date(checkin.getTime() + nights * dayMs);
  return { checkin: toIsoDate(checkin), checkout: toIsoDate(checkout) };
}

export class BookingBuilder {
  private data: BookingRequest = {
    roomid: 1,
    firstname: `Qa${capitalize(randomLetters(6))}`, // API allows 3–18 chars
    lastname: `Test${capitalize(randomLetters(6))}`, // API allows 3–30 chars
    depositpaid: false,
    email: `qa.${randomLetters(8)}@example.com`,
    phone: '01234567890', // API requires 11–21 chars
    bookingdates: randomFutureDates(),
  };

  withRoom(roomid: number): this {
    this.data.roomid = roomid;
    return this;
  }

  withFirstname(firstname: string): this {
    this.data.firstname = firstname;
    return this;
  }

  withLastname(lastname: string): this {
    this.data.lastname = lastname;
    return this;
  }

  withDates(dates: BookingDates): this {
    this.data.bookingdates = dates;
    return this;
  }

  withDepositPaid(paid = true): this {
    this.data.depositpaid = paid;
    return this;
  }

  build(): BookingRequest {
    return structuredClone(this.data);
  }
}

export function buildContactMessage(overrides: Partial<ContactMessage> = {}): ContactMessage {
  return {
    name: `Qa ${capitalize(randomLetters(6))}`,
    email: `qa.${randomLetters(8)}@example.com`,
    phone: '01234567890',
    subject: 'Automated test enquiry',
    description: 'This is an automated test message, please ignore it.',
    ...overrides,
  };
}
