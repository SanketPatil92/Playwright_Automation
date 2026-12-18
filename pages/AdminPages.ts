import { Locator, Page } from '@playwright/test';

/**
 * Page Objects for screens behind the admin login.
 * Grouped in one file while they are small; split them out as they grow.
 */

/** Shared admin navigation bar, present on every logged-in admin page. */
export class AdminNav {
  readonly roomsLink: Locator;
  readonly reportLink: Locator;
  readonly logoutButton: Locator;

  constructor(page: Page) {
    const nav = page.getByRole('navigation');
    this.roomsLink = nav.getByRole('link', { name: 'Rooms', exact: true });
    this.reportLink = nav.getByRole('link', { name: 'Report' });
    this.logoutButton = nav.getByRole('button', { name: 'Logout' });
  }
}

/** "/admin/room/{id}": room details plus the list of its bookings. */
export class AdminRoomPage {
  readonly nav: AdminNav;
  readonly heading: Locator;

  constructor(private readonly page: Page) {
    this.nav = new AdminNav(page);
    this.heading = page.getByRole('heading', { name: /^Room: / });
  }

  async goto(roomId: number): Promise<void> {
    await this.page.goto(`/admin/room/${roomId}`);
  }

  /**
   * A booking row in the room's booking list. Each row is a `.detail` div whose
   * paragraphs hold first name, last name, price, deposit, check-in, check-out.
   */
  bookingRow(firstname: string, lastname: string): Locator {
    return this.page
      .locator('.detail')
      .filter({ has: this.page.getByText(firstname, { exact: true }) })
      .filter({ has: this.page.getByText(lastname, { exact: true }) });
  }
}
