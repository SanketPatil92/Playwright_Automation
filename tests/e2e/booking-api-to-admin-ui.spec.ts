import { test, expect } from '../../fixtures/test-fixtures';
import { BookingBuilder } from '../../utils/test-data';

/**
 * Hybrid test: set up state quickly through the API, verify it through the UI.
 * This is usually the best value-per-second E2E pattern: you only drive the
 * browser for the part you actually want to check.
 */
test.describe('Booking created via API', () => {
  test('appears in the admin room view', async ({ api, adminApi, adminRoomPage }) => {
    const request = new BookingBuilder().withRoom(1).build();
    const { bookingid } = await api.createBooking(request);

    try {
      await adminRoomPage.goto(request.roomid);
      await expect(adminRoomPage.heading).toBeVisible();

      const row = adminRoomPage.bookingRow(request.firstname, request.lastname);
      await expect(row).toBeVisible();
      await expect(row).toContainText(request.bookingdates.checkin);
      await expect(row).toContainText(request.bookingdates.checkout);
    } finally {
      await adminApi.deleteBooking(bookingid);
    }
  });
});
