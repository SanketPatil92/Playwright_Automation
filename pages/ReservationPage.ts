import { Locator, Page } from '@playwright/test';
import type { BookingDates } from '../utils/types';

export interface GuestDetails {
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
}

/**
 * Page Object for a room's reservation page: /reservation/{roomId}?checkin=..&checkout=..
 *
 * The page reads the stay dates from the URL, so we open it with explicit dates
 * rather than clicking through the calendar widget. That keeps the test focused
 * on the booking form and immune to calendar UI quirks.
 */
export class ReservationPage {
  readonly reserveButton: Locator;
  readonly firstname: Locator;
  readonly lastname: Locator;
  readonly email: Locator;
  readonly phone: Locator;
  readonly confirmationHeading: Locator;

  constructor(private readonly page: Page) {
    // The same "Reserve Now" button first reveals the form, then submits it.
    this.reserveButton = page.getByRole('button', { name: 'Reserve Now' });
    this.firstname = page.getByRole('textbox', { name: 'Firstname' });
    this.lastname = page.getByRole('textbox', { name: 'Lastname' });
    this.email = page.getByRole('textbox', { name: 'Email' });
    this.phone = page.getByRole('textbox', { name: 'Phone' });
    this.confirmationHeading = page.getByRole('heading', { name: 'Booking Confirmed' });
  }

  async open(roomId: number, dates: BookingDates): Promise<void> {
    await this.page.goto(`/reservation/${roomId}?checkin=${dates.checkin}&checkout=${dates.checkout}`);
  }

  async book(guest: GuestDetails): Promise<void> {
    await this.reserveButton.click(); // reveal the guest form
    await this.firstname.fill(guest.firstname);
    await this.lastname.fill(guest.lastname);
    await this.email.fill(guest.email);
    await this.phone.fill(guest.phone);
    await this.reserveButton.click(); // submit
  }

  /** The confirmation card shows the booked range as "YYYY-MM-DD - YYYY-MM-DD". */
  confirmedDates(dates: BookingDates): Locator {
    return this.page.getByText(`${dates.checkin} - ${dates.checkout}`);
  }
}
