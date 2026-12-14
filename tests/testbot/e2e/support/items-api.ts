// Shared helpers for the shopping list's /api/items endpoints.
import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** The app's address, read only from its variable: a default would quietly test the wrong place. */
export function appUrl(): string {
  const url = process.env.SKYRAMP_TEST_BASE_URL;
  if (!url) throw new Error("SKYRAMP_TEST_BASE_URL is not set: point it at the shopping list app");
  return url.replace(/\/$/, "");
}

/** The pages' address, read only from its variable. */
export function pagesUrl(): string {
  const url = process.env.SKYRAMP_TEST_SERVICE_URL_UI;
  if (!url) throw new Error("SKYRAMP_TEST_SERVICE_URL_UI is not set: point it at the shopping list pages");
  return url.replace(/\/$/, "");
}

/** A name no other run or test uses, so a test finds its own item by it. */
export function uniqueName(base: string): string {
  return `${base}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const res = await request.get(`${appUrl()}/api/items`);
  if (res.status() !== 200) throw new Error(`GET /api/items answered ${res.status()}`);
  return (await res.json()) as Item[];
}

/** Deletes every item with one of these names (what a test made), so the app is left as it was. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  for (const item of await listItems(request)) {
    if (names.includes(item.name)) await request.delete(`${appUrl()}/api/items/${item.id}`);
  }
}
