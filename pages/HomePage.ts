import { Locator, Page } from '@playwright/test';
import type { ContactMessage } from '../utils/types';

/**
 * Page Object for the public home page ("/").
 *
 * A Page Object holds the locators and user actions for one page, so tests
 * say *what* they do (`home.submitContactForm(...)`) and only this file
 * knows *how* (which selectors). When the UI changes, you fix it here once.
 *
 * Locators prefer accessible roles/labels (getByRole, getByLabel): they match
 * what a user sees and survive CSS refactors better than class names.
 */
export class HomePage {
  readonly contactSection: Locator;
  readonly contactName: Locator;
  readonly contactEmail: Locator;
  readonly contactPhone: Locator;
  readonly contactSubject: Locator;
  readonly contactMessage: Locator;
  readonly contactSubmit: Locator;
  /** Validation errors render as <p> elements inside the alert under the form. */
  readonly contactErrors: Locator;

  constructor(private readonly page: Page) {
    this.contactSection = page.locator('#contact');
    this.contactName = this.contactSection.getByLabel('Name');
    this.contactEmail = this.contactSection.getByLabel('Email');
    this.contactPhone = this.contactSection.getByLabel('Phone');
    this.contactSubject = this.contactSection.getByLabel('Subject');
    // The message textarea has no accessible name, so fall back to its id.
    this.contactMessage = this.contactSection.locator('#description');
    this.contactSubmit = this.contactSection.getByRole('button', { name: 'Submit' });
    this.contactErrors = this.contactSection.locator('.alert p');
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  async fillContactForm(message: Partial<ContactMessage>): Promise<void> {
    if (message.name !== undefined) await this.contactName.fill(message.name);
    if (message.email !== undefined) await this.contactEmail.fill(message.email);
    if (message.phone !== undefined) await this.contactPhone.fill(message.phone);
    if (message.subject !== undefined) await this.contactSubject.fill(message.subject);
    if (message.description !== undefined) await this.contactMessage.fill(message.description);
  }

  async submitContactForm(message: Partial<ContactMessage> = {}): Promise<void> {
    await this.fillContactForm(message);
    await this.contactSubmit.click();
  }

  /** "Thanks for getting in touch <name>!" replaces the form on success. */
  contactSuccessHeading(name: string): Locator {
    return this.contactSection.getByRole('heading', { name: `Thanks for getting in touch ${name}!` });
  }
}
