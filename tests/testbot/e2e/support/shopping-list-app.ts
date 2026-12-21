// Shared by the shopping list tests: where the app is, and how a test names and removes the items it adds.
import type { APIRequestContext } from "@playwright/test";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: point it at the shopping list app`);
  return value.replace(/\/$/, "");
}

/** The items API (SKYRAMP_TEST_BASE_URL). */
export const apiUrl = () => requireEnv("SKYRAMP_TEST_BASE_URL");
/** The shopping list page (SKYRAMP_TEST_SERVICE_URL_UI). */
export const pageUrl = () => requireEnv("SKYRAMP_TEST_SERVICE_URL_UI");

/** Every item a test adds carries this marker, so a cleanup can find what a stopped run left behind. */
export const TEST_ITEM_MARKER = "tbqty";

export function uniqueName(base: string): string {
  return `${base} ${TEST_ITEM_MARKER}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export type Item = { id: number; name: string; qty: number };

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${apiUrl()}/api/items`);
  if (!response.ok()) throw new Error(`GET /api/items answered ${response.status()}`);
  return response.json();
}

/** Removes every item with exactly this name. */
export async function deleteItemsNamed(request: APIRequestContext, name: string): Promise<void> {
  for (const item of (await listItems(request)).filter((i) => i.name === name)) {
    await request.delete(`${apiUrl()}/api/items/${item.id}`);
  }
}
