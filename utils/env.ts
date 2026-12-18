import dotenv from 'dotenv';
import path from 'path';

/**
 * Single source of truth for environment configuration.
 *
 * - Loads `.env` from the project root (if present).
 * - Falls back to safe defaults so the suite runs out of the box.
 * - Everything else imports `env` instead of touching `process.env` directly,
 *   which keeps config typed and in one place.
 */
dotenv.config({ path: path.resolve(__dirname, '..', '.env'), quiet: true });

function read(name: string, fallback: string): string {
  const value = process.env[name];
  return value && value.trim() !== '' ? value.trim() : fallback;
}

export const env = {
  baseURL: read('BASE_URL', 'https://automationintesting.online'),
  adminUsername: read('ADMIN_USERNAME', 'admin'),
  adminPassword: read('ADMIN_PASSWORD', 'password'),
} as const;

/** Where the authenticated admin browser state is saved by the setup project. */
export const ADMIN_STORAGE_STATE = path.resolve(__dirname, '..', 'playwright', '.auth', 'admin.json');
