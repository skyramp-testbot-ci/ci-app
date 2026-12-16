import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Reads the app's address from SKYRAMP_TEST_SERVICE_URL_WEB, and stops with an error naming it when it is unset. */
export function requiredUrl(): string {
  const value = process.env.SKYRAMP_TEST_SERVICE_URL_WEB;
  if (!value) throw new Error("SKYRAMP_TEST_SERVICE_URL_WEB is not set: point it at the shopping list app");
  return value.replace(/\/+$/, "");
}

/** A name unique to this run, so a test finds its own items among those other tests add. */
export function uniqueName(base: string): string {
  return `${base}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function listItems(request: APIRequestContext, apiUrl: string): Promise<Item[]> {
  const response = await request.get(`${apiUrl}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return (await response.json()) as Item[];
}

/** Removes every item with one of these names: what a test made, found by the names it sent. */
export async function deleteItemsNamed(request: APIRequestContext, apiUrl: string, names: string[]): Promise<void> {
  const items = await listItems(request, apiUrl);
  for (const item of items.filter((i) => names.includes(i.name))) {
    await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}
