import { test, expect } from '../../fixtures/test-fixtures';
import { BookingBuilder } from '../../utils/test-data';

test.describe('Room booking', () => {
  test('guest can book a room and sees a confirmation', async ({ reservationPage, adminApi }) => {
    // Builder gives unique guest names + random far-future dates (shared public site).
    const booking = new BookingBuilder().withRoom(1).build();

    await test.step('open the reservation page for the chosen dates', async () => {
      await reservationPage.open(booking.roomid, booking.bookingdates);
      await expect(reservationPage.reserveButton).toBeVisible();
    });

    await test.step('fill guest details and reserve', async () => {
      await reservationPage.book(booking);
    });

    await test.step('confirmation shows the booked dates', async () => {
      await expect(reservationPage.confirmationHeading).toBeVisible();
      await expect(reservationPage.confirmedDates(booking.bookingdates)).toBeVisible();
    });

    // Cleanup: the UI never shows the booking id, so find it via the API by guest name.
    await adminApi.deleteBookingsByGuest(booking.roomid, booking.firstname, booking.lastname);
  });
});
