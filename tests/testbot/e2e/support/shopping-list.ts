import { randomUUID } from "node:crypto";
import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** The app's address. These tests also run outside Testbot, so there is no default: an unset variable stops them. */
export function appUrl(): string {
  const url = process.env.SKYRAMP_TEST_BASE_URL;
  if (!url) throw new Error("SKYRAMP_TEST_BASE_URL is not set: set it to the shopping list app's address");
  return url.replace(/\/$/, "");
}

/** The pages' address, read the same way. */
export function pagesUrl(): string {
  const url = process.env.SKYRAMP_TEST_SERVICE_URL_UI;
  if (!url) throw new Error("SKYRAMP_TEST_SERVICE_URL_UI is not set: set it to the shopping list page's address");
  return url.replace(/\/$/, "");
}

/** A name no other test run uses, so a test finds its own item in the shared list. */
export function uniqueName(base: string): string {
  return `${base} ${randomUUID().slice(0, 8)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${appUrl()}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return response.json();
}

/** Removes every item with one of these names; used after each test, passed or failed. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  for (const item of await listItems(request)) {
    if (names.includes(item.name)) await request.delete(`${appUrl()}/api/items/${item.id}`);
  }
}
