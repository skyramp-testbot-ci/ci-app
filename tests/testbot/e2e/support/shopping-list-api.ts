import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Names every item these tests create carry, so a cleanup can find what they left. */
export const TEST_ITEM_MARKER = "tb-e2e-";

/** The address of a service, read only from its variable: a default would quietly test the wrong app. */
export function serviceUrl(variable: "SKYRAMP_TEST_BASE_URL" | "SKYRAMP_TEST_SERVICE_URL_UI"): string {
  const value = process.env[variable];
  if (!value) throw new Error(`${variable} is not set: set it to the shopping list app's address`);
  return value.replace(/\/+$/, "");
}

/** A name unique to this run, starting with the plain name the case uses (Milk, Bread, ...). */
export function uniqueName(plain: string): string {
  return `${plain} ${TEST_ITEM_MARKER}${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${serviceUrl("SKYRAMP_TEST_BASE_URL")}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return (await response.json()) as Item[];
}

/** Deletes every item with one of these names, through the API. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  const base = serviceUrl("SKYRAMP_TEST_BASE_URL");
  for (const item of await listItems(request)) {
    if (names.includes(item.name)) await request.delete(`${base}/api/items/${item.id}`);
  }
}
