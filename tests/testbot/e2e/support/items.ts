// Shared by the shopping-list API and page tests: where the app is, and removing the items a test made.
import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Reads an address from its variable; stops with an error naming it when it is unset. */
export function requireUrl(variable: string): string {
  const value = process.env[variable];
  if (!value) throw new Error(`${variable} is not set: it must name the shopping-list app's address`);
  return value.replace(/\/+$/, "");
}

/** Deletes each item by id through the API; an id already gone (404) is fine. */
export async function deleteItems(request: APIRequestContext, baseUrl: string, ids: number[]): Promise<void> {
  for (const id of ids) {
    const response = await request.delete(`${baseUrl}/api/items/${id}`);
    if (![204, 404].includes(response.status())) {
      throw new Error(`cleanup: DELETE /api/items/${id} answered ${response.status()}`);
    }
  }
}

/** Deletes every item with exactly this name (for items made through the page, whose id the test does not see). */
export async function deleteItemsNamed(request: APIRequestContext, baseUrl: string, name: string): Promise<void> {
  const items: Item[] = await (await request.get(`${baseUrl}/api/items`)).json();
  await deleteItems(
    request,
    baseUrl,
    items.filter((item) => item.name === name).map((item) => item.id),
  );
}
