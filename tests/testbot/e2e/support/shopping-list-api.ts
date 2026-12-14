import type { APIRequestContext } from "@playwright/test";

export interface Item {
  id: number;
  name: string;
  qty: number;
}

/** Reads an address from its variable; stops with an error naming it when it is unset. */
export function requiredUrl(variable: string): string {
  const value = process.env[variable];
  if (!value) throw new Error(`${variable} is not set: it must give the shopping list app's address`);
  return value.replace(/\/+$/, "");
}

/** A name unique to this run, so tests running at the same time find only their own records. */
export function uniqueName(base: string): string {
  return `${base} testbot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function listItems(request: APIRequestContext, apiUrl: string): Promise<Item[]> {
  const response = await request.get(`${apiUrl}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return (await response.json()) as Item[];
}

/** Deletes every item with one of the given names (what a test made), whatever qty it was stored with. */
export async function deleteItemsNamed(request: APIRequestContext, apiUrl: string, names: string[]): Promise<void> {
  const items = await listItems(request, apiUrl);
  for (const item of items.filter((i) => names.includes(i.name))) {
    await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}
