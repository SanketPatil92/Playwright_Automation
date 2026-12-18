import { test, expect } from '../../fixtures/test-fixtures';
import { BookingBuilder } from '../../utils/test-data';
import type { ValidationError } from '../../utils/types';

test.describe('Booking API - invalid input', () => {
  test('invalid booking payload is rejected with 400 and field errors', async ({ api }) => {
    // Start from a valid booking and break two fields on purpose.
    const { lastname: _omitted, ...withoutLastname } = new BookingBuilder().build();
    const payload = { ...withoutLastname, firstname: 'A' }; // firstname must be 3–18 chars

    const response = await api.postBooking(payload);

    expect(response.status()).toBe(400);
    const body = (await response.json()) as ValidationError;
    expect(body.fieldErrors).toEqual(
      expect.arrayContaining(['size must be between 3 and 18', 'Lastname should not be blank']),
    );
  });
});
