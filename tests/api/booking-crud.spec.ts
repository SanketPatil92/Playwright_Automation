import { test, expect } from '../../fixtures/test-fixtures';
import { BookingBuilder } from '../../utils/test-data';

test.describe('Booking API', () => {
  test('create a booking, then read it back by id', async ({ api, adminApi }) => {
    const request = new BookingBuilder().withRoom(2).withDepositPaid().build();

    // Creating a booking is public (guests do it from the site).
    const created = await api.createBooking(request);
    expect(created.bookingid).toBeGreaterThan(0);

    try {
      // Reading it back needs admin auth.
      const fetched = await adminApi.getBooking(created.bookingid);
      expect(fetched).toMatchObject({
        bookingid: created.bookingid,
        roomid: request.roomid,
        firstname: request.firstname,
        lastname: request.lastname,
        depositpaid: true,
        bookingdates: request.bookingdates,
      });
    } finally {
      // Always clean up, even if an assertion above failed.
      await adminApi.deleteBooking(created.bookingid);
    }
  });
});
