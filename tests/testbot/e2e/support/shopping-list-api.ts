// Shared by the shopping list tests: where the app is, and its /api/items calls.
import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Reads an address from its variable; stops with an error naming it when unset, so no default address is tested. */
export function requireUrl(variable: string): string {
  const value = process.env[variable];
  if (!value) throw new Error(`${variable} is not set: it must give the shopping list app's address`);
  return value.replace(/\/+$/, "");
}

export const apiBaseUrl = () => requireUrl("SKYRAMP_TEST_BASE_URL");

/** A name unique to this run, so a test finds (and cleans up) only what it made. */
export const uniqueName = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${apiBaseUrl()}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return response.json();
}

/** Deletes every item whose name (trimmed) is one of the given names. */
export async function deleteItemsNamed(request: APIRequestContext, ...names: string[]): Promise<void> {
  const wanted = new Set(names.map((n) => n.trim()));
  for (const item of await listItems(request)) {
    if (wanted.has(item.name)) await request.delete(`${apiBaseUrl()}/api/items/${item.id}`);
  }
}
