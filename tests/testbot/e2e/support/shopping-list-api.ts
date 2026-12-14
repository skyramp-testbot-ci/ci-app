// Shared by the shopping list tests: where the app is, unique item names, and removing what a test made.
import { randomUUID } from "node:crypto";
import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Reads an address from its variable; stops with an error naming it when it is unset. */
export function requiredUrl(variable: string): string {
  const value = process.env[variable];
  if (!value) throw new Error(`${variable} is not set: it must give the shopping list app's address`);
  return value.replace(/\/+$/, "");
}

export const apiUrl = () => requiredUrl("SKYRAMP_TEST_BASE_URL");
export const pageUrl = () => requiredUrl("SKYRAMP_TEST_SERVICE_URL_UI");

/** A name unique to this run, ending in " tb-<8 hex>" so a fallback cleanup can find it. */
export function uniqueName(base: string): string {
  return `${base} tb-${randomUUID().slice(0, 8)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${apiUrl()}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return (await response.json()) as Item[];
}

export const sumQty = (items: Item[]) => items.reduce((sum, item) => sum + item.qty, 0);

/** Deletes every item with one of these names (what a test made through the page, where it has no id). */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  const items = await listItems(request);
  for (const item of items.filter((i) => names.includes(i.name))) {
    await request.delete(`${apiUrl()}/api/items/${item.id}`);
  }
}

/** Total the page should show: the total before, plus what other tests changed meanwhile, plus this item's qty. */
export function expectedTotal(before: Item[], after: Item[], name: string, qty: number): number {
  const others = after.filter((item) => item.name !== name);
  const changedByOthers = sumQty(others) - sumQty(before);
  return sumQty(before) + changedByOthers + qty;
}
