// Shared by the shopping list API and page tests: where the app is, and removing the items a test made.
import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Reads an address from its variable; stops with an error naming it when unset. */
export function requireUrl(variable: string): string {
  const value = process.env[variable];
  if (!value) throw new Error(`${variable} is not set: set it to the shopping list app's address`);
  return value.replace(/\/+$/, "");
}

/** A suffix that keeps names this test makes apart from those of other runs. */
export function uniqueSuffix(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export async function listItems(request: APIRequestContext, baseUrl: string): Promise<Item[]> {
  const response = await request.get(`${baseUrl}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return (await response.json()) as Item[];
}

/** Deletes the items with these ids, ignoring ones already gone. */
export async function deleteItems(request: APIRequestContext, baseUrl: string, ids: number[]): Promise<void> {
  for (const id of ids) await request.delete(`${baseUrl}/api/items/${id}`);
}

/** Deletes every item with one of these names. */
export async function deleteItemsNamed(request: APIRequestContext, baseUrl: string, names: string[]): Promise<void> {
  const items = await listItems(request, baseUrl);
  await deleteItems(
    request,
    baseUrl,
    items.filter((item) => names.includes(item.name)).map((item) => item.id),
  );
}
