import { test, expect } from '../../fixtures/test-fixtures';
import { buildContactMessage } from '../../utils/test-data';

test.describe('Contact form', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('shows validation errors for empty and invalid input', async ({ homePage }) => {
    // The server returns errors in no fixed order, so check each one individually.
    const expectError = (message: string) =>
      expect(homePage.contactErrors.filter({ hasText: message })).toBeVisible();

    await test.step('empty submit lists every required-field error', async () => {
      await homePage.submitContactForm();
      await expectError('Name may not be blank');
      await expectError('Email may not be blank');
      await expectError('Phone may not be blank');
      await expectError('Subject may not be blank');
      await expectError('Message may not be blank');
    });

    await test.step('too-short values report length rules', async () => {
      const valid = buildContactMessage();
      await homePage.submitContactForm({ ...valid, phone: '123', subject: 'Hi', description: 'Too short' });
      await expectError('Phone must be between 11 and 21 characters.');
      await expectError('Subject must be between 5 and 100 characters.');
      await expectError('Message must be between 20 and 2000 characters.');
      // The "blank" errors for fields we filled must be gone now.
      await expect(homePage.contactErrors.filter({ hasText: 'Name may not be blank' })).toHaveCount(0);
      // Nothing was sent, so the success message must not appear.
      await expect(homePage.contactSuccessHeading(valid.name)).toHaveCount(0);
    });
  });
});
