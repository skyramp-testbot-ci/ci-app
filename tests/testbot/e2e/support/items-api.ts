// Calls to the shopping list's JSON API that the tests use to arrange and clean up their own items.
import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** The app's address, from SKYRAMP_TEST_BASE_URL; stops when it is unset rather than testing some default address. */
export function appUrl(): string {
  const url = process.env.SKYRAMP_TEST_BASE_URL;
  if (!url) throw new Error("SKYRAMP_TEST_BASE_URL is not set: set it to the shopping list app's address");
  return url.replace(/\/$/, "");
}

/** The shopping list pages' address, from SKYRAMP_TEST_SERVICE_URL_UI. */
export function pagesUrl(): string {
  const url = process.env.SKYRAMP_TEST_SERVICE_URL_UI;
  if (!url) throw new Error("SKYRAMP_TEST_SERVICE_URL_UI is not set: set it to the shopping list page's address");
  return url.replace(/\/$/, "");
}

/** A name no other run or test uses, so a test finds and removes only what it made. */
export function uniqueName(base: string): string {
  return `${base} ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${appUrl()}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return response.json();
}

/** Removes every item with one of these names, so a test leaves the app as it found it. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  for (const item of await listItems(request)) {
    if (names.includes(item.name)) await request.delete(`${appUrl()}/api/items/${item.id}`);
  }
}

/**
 * The total the page should show now: the total it showed before (with the items listed then), plus the quantity
 * this test entered for the item it added, plus what other tests running at the same time added or removed meanwhile.
 */
export function expectedTotal(totalBefore: number, listBefore: Item[], listNow: Item[], myName: string, myQty: number): number {
  const beforeIds = new Set(listBefore.map((i) => i.id));
  const nowIds = new Set(listNow.map((i) => i.id));
  const othersAdded = listNow.filter((i) => !beforeIds.has(i.id) && i.name !== myName).reduce((s, i) => s + i.qty, 0);
  const othersRemoved = listBefore.filter((i) => !nowIds.has(i.id)).reduce((s, i) => s + i.qty, 0);
  return totalBefore + myQty + othersAdded - othersRemoved;
}
