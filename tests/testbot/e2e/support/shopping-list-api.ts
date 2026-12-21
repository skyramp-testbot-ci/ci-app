// Shared by the shopping list tests: where the app is, and how a test makes and removes its own items.
import { randomUUID } from "node:crypto";
import type { APIRequestContext } from "@playwright/test";

export interface Item {
  id: number;
  name: string;
  qty: number;
}

/** The app's address, from SKYRAMP_TEST_BASE_URL; there is no default, so an unset variable never tests the wrong place. */
export function appUrl(): string {
  const url = process.env.SKYRAMP_TEST_BASE_URL;
  if (!url) throw new Error("SKYRAMP_TEST_BASE_URL is not set: set it to the shopping list app's address");
  return url.replace(/\/$/, "");
}

/** A name unique to this run, starting with the given one, so a test finds its own item and its cleanup removes only that. */
export function uniqueName(base: string): string {
  return `${base} tb-${randomUUID().slice(0, 8)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${appUrl()}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return response.json();
}

/** Removes every item with one of these names; an item already gone is fine. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  if (names.length === 0) return;
  for (const item of await listItems(request)) {
    if (names.includes(item.name)) await request.delete(`${appUrl()}/api/items/${item.id}`);
  }
}
