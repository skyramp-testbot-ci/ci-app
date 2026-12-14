import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** The app's address, read only from its variable: a default would quietly test the wrong place. */
export function appUrl(): string {
  const url = process.env.SKYRAMP_TEST_SERVICE_URL_UI || process.env.SKYRAMP_TEST_BASE_URL;
  if (!url) throw new Error("Set SKYRAMP_TEST_BASE_URL (or SKYRAMP_TEST_SERVICE_URL_UI) to the shopping list app's address");
  return url.replace(/\/$/, "");
}

/** A name no other run uses, so a test finds and removes only what it made. */
export function uniqueName(base: string): string {
  return `${base} ${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${appUrl()}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return response.json();
}

/** Removes every item with one of these names; nothing left is fine. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  for (const item of await listItems(request)) {
    if (names.includes(item.name)) await request.delete(`${appUrl()}/api/items/${item.id}`);
  }
}
