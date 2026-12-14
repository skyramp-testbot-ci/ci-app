import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** The address of the app under test, read only from its variable. */
export function appUrl(): string {
  const value = process.env.SKYRAMP_TEST_SERVICE_URL_WEB;
  if (!value) throw new Error("SKYRAMP_TEST_SERVICE_URL_WEB is not set: point it at the shopping list app");
  return value.replace(/\/$/, "");
}

/** A name unique to this run, so a test finds only the items it made. */
export function uniqueName(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${appUrl()}/api/items`);
  return (await response.json()) as Item[];
}

/** Removes every item with one of these names, so a test leaves the app as it found it. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  for (const item of await listItems(request)) {
    if (names.includes(item.name)) await request.delete(`${appUrl()}/api/items/${item.id}`);
  }
}
