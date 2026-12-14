// Shared by the shopping-list tests: where the app is, unique item names, and removing what a test added.
import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Every item these tests add starts with this, so a leftover can be found and removed. */
export const ITEM_PREFIX = "tb-qty";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: point it at the shopping-list app`);
  return value.replace(/\/$/, "");
}

/** The app's API address. */
export const apiBaseUrl = (): string => requireEnv("SKYRAMP_TEST_BASE_URL");

/** The address the pages are served from. */
export const uiBaseUrl = (): string => requireEnv("SKYRAMP_TEST_SERVICE_URL_UI");

/** A name no other test or run uses, e.g. "Milk tb-qty-1700000000000-ab12". */
export function uniqueName(base: string): string {
  return `${base} ${ITEM_PREFIX}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${apiBaseUrl()}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return (await response.json()) as Item[];
}

/** Deletes every item whose name is one of `names`. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  if (names.length === 0) return;
  for (const item of await listItems(request)) {
    if (names.includes(item.name)) await request.delete(`${apiBaseUrl()}/api/items/${item.id}`);
  }
}
