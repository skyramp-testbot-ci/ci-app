// The shopping list API as these tests reach it: its addresses, the items they add, and their removal.
import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

function address(variable: string): string {
  const value = process.env[variable];
  if (!value) throw new Error(`${variable} is not set: give it the address of the app under test`);
  return value.replace(/\/$/, "");
}

/** The API's items collection. */
export const itemsUrl = () => `${address("SKYRAMP_TEST_BASE_URL")}/api/items`;

/** The shopping list page. */
export const pageUrl = () => `${address("SKYRAMP_TEST_SERVICE_URL_UI")}/`;

/** A name no other item has. The area ("api", "ui") tells which test file made it. */
export const uniqueName = (label: string, area: string) =>
  `${label} testbot-${area}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(itemsUrl());
  if (response.status() !== 200) throw new Error(`GET ${itemsUrl()} answered ${response.status()}`);
  return response.json();
}

/** Deletes the items with these names, found in the list so that one whose test stopped early goes too. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  for (const item of await listItems(request)) {
    if (!names.includes(item.name)) continue;
    const response = await request.delete(`${itemsUrl()}/${item.id}`);
    if (response.status() !== 204) throw new Error(`DELETE ${itemsUrl()}/${item.id} answered ${response.status()}`);
  }
}
