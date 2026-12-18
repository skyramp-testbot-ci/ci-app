// Shared helpers for the shopping list API: the app's address, unique item names and cleanup.
import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Prefix of every item these tests create, so a leftover can be found and removed (.skyramp/cleanup). */
export const NAME_PREFIX = "tb-qty-";

export const VALIDATION_ERROR = "name is required and qty must be a whole number of at least 1";

/** The app's address, from SKYRAMP_TEST_BASE_URL; stops when it is unset rather than testing a default host. */
export function appUrl(): string {
  const url = process.env.SKYRAMP_TEST_BASE_URL;
  if (!url) throw new Error("SKYRAMP_TEST_BASE_URL is not set: set it to the shopping list app's address");
  return url.replace(/\/$/, "");
}

/** A name no other test or run uses. */
export function uniqueName(label: string): string {
  return `${NAME_PREFIX}${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${appUrl()}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return response.json();
}

/** Deletes every item whose name is one of the given names. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  const items = await listItems(request);
  for (const item of items.filter((i) => names.includes(i.name))) {
    await request.delete(`${appUrl()}/api/items/${item.id}`);
  }
}
