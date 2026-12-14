import { expect, type APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** The shopping-list app's address, read only from its variable: a default would quietly test the wrong place. */
export function appUrl(): string {
  const url = process.env.SKYRAMP_TEST_SERVICE_URL_WEB;
  if (!url) throw new Error("$SKYRAMP_TEST_SERVICE_URL_WEB is not set: point it at the shopping-list app");
  return url.replace(/\/$/, "");
}

/** A name unique to this run, so a test finds and removes only what it made. */
export function uniqueName(base: string): string {
  return `${base}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${appUrl()}/api/items`);
  expect(response.status()).toBe(200);
  return response.json();
}

/** Deletes every item whose name is one of `names`; safe to call when none remain. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  const items = await listItems(request);
  for (const item of items.filter((i) => names.includes(i.name))) {
    await request.delete(`${appUrl()}/api/items/${item.id}`);
  }
}
