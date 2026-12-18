/**
 * TypeScript shapes for the restful-booker-platform API.
 * Typing responses means a typo like `booking.firstName` fails at compile time,
 * not as a confusing `undefined` at runtime.
 */

export interface BookingDates {
  checkin: string; // YYYY-MM-DD
  checkout: string; // YYYY-MM-DD
}

/** Payload for POST /api/booking. */
export interface BookingRequest {
  roomid: number;
  firstname: string;
  lastname: string;
  depositpaid: boolean;
  email: string;
  phone: string;
  bookingdates: BookingDates;
}

/** A booking as the API returns it (no email/phone). */
export interface Booking {
  bookingid: number;
  roomid: number;
  firstname: string;
  lastname: string;
  depositpaid: boolean;
  bookingdates: BookingDates;
}

/** Response body of POST /api/booking (201). */
export interface CreatedBooking {
  bookingid: number;
  booking: Booking;
}

/** Response body of GET /api/booking?roomid=N. */
export interface BookingList {
  bookings: Booking[];
}

/** Body of a 400 validation error. */
export interface ValidationError {
  error: string;
  errorCode: number;
  errorMessage: string;
  fieldErrors: string[];
}

export interface ContactMessage {
  name: string;
  email: string;
  phone: string;
  subject: string;
  description: string;
}
