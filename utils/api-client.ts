import { APIRequestContext, APIResponse, expect } from '@playwright/test';
import { env } from './env';
import type { Booking, BookingList, BookingRequest, CreatedBooking } from './types';

/**
 * Typed wrapper around Playwright's `request` fixture (APIRequestContext).
 *
 * Why wrap it?
 *  - Tests read as intent (`api.createBooking(data)`) instead of URLs + headers.
 *  - Endpoint paths and auth handling live in one place.
 *  - Two flavours of method:
 *      * raw ones (`postBooking`) return the APIResponse, for asserting status codes
 *        in negative tests;
 *      * convenience ones (`createBooking`) assert success and return typed JSON.
 *
 * Auth: the API issues a `token` cookie on login. We keep it and send it as a
 * Cookie header on admin-only calls.
 */
export class ApiClient {
  private token?: string;

  constructor(private readonly request: APIRequestContext) {}

  private get authHeaders(): Record<string, string> {
    if (!this.token) throw new Error('ApiClient is not logged in. Call login() first.');
    return { Cookie: `token=${this.token}` };
  }

  // ---------- auth ----------

  /** Raw login call: returns the response so tests can assert on it. */
  async postLogin(username: string, password: string): Promise<APIResponse> {
    return this.request.post('/api/auth/login', { data: { username, password } });
  }

  /** Logs in as admin and stores the token for later calls. Returns the token. */
  async login(username = env.adminUsername, password = env.adminPassword): Promise<string> {
    // The public demo's login endpoint sometimes answers 502. `toPass` retries the
    // block until it succeeds or the timeout expires, which absorbs those blips.
    let response!: APIResponse;
    await expect(async () => {
      response = await this.postLogin(username, password);
      expect(response.status(), 'admin login should succeed').toBe(200);
    }).toPass({ intervals: [1_000, 2_000, 5_000], timeout: 20_000 });
    const cookie = response.headersArray().find(
      (h) => h.name.toLowerCase() === 'set-cookie' && h.value.startsWith('token='),
    );
    const token = cookie?.value.match(/^token=([^;]+)/)?.[1];
    if (!token) throw new Error('Login succeeded but no token cookie was returned');
    this.token = token;
    return token;
  }

  async validateToken(token: string): Promise<APIResponse> {
    return this.request.post('/api/auth/validate', { data: { token } });
  }

  // ---------- bookings ----------

  /** Raw create call (no assertions). Use for negative tests. */
  async postBooking(data: Partial<BookingRequest> | Record<string, unknown>): Promise<APIResponse> {
    return this.request.post('/api/booking', { data });
  }

  /** Creates a booking, asserts 201, returns the typed body. */
  async createBooking(data: BookingRequest): Promise<CreatedBooking> {
    const response = await this.postBooking(data);
    expect(response.status(), `create booking failed: ${await response.text()}`).toBe(201);
    return (await response.json()) as CreatedBooking;
  }

  async getBooking(bookingId: number): Promise<Booking> {
    const response = await this.request.get(`/api/booking/${bookingId}`, { headers: this.authHeaders });
    expect(response.status()).toBe(200);
    return (await response.json()) as Booking;
  }

  async getBookings(roomId: number): Promise<Booking[]> {
    const response = await this.request.get('/api/booking', {
      params: { roomid: roomId },
      headers: this.authHeaders,
    });
    expect(response.status()).toBe(200);
    return ((await response.json()) as BookingList).bookings;
  }

  async deleteBooking(bookingId: number): Promise<void> {
    const response = await this.request.delete(`/api/booking/${bookingId}`, { headers: this.authHeaders });
    expect([200, 202, 404], 'delete booking').toContain(response.status());
  }

  /** Cleanup helper for bookings made through the UI, where we never see the id. */
  async deleteBookingsByGuest(roomId: number, firstname: string, lastname: string): Promise<void> {
    const matches = (await this.getBookings(roomId)).filter(
      (b) => b.firstname === firstname && b.lastname === lastname,
    );
    for (const booking of matches) await this.deleteBooking(booking.bookingid);
  }
}
