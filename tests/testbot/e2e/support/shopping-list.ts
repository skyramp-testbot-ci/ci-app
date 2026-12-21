import { randomUUID } from "node:crypto";
import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Prefix of every item name these tests create, so .skyramp/cleanup can find leftovers. */
export const TEST_ITEM_PREFIX = "tb-e2e";

/** The shopping-list app's address; stops with an error naming the variable when it is unset. */
export function appUrl(): string {
  const url = process.env.SKYRAMP_TEST_BASE_URL;
  if (!url) throw new Error("SKYRAMP_TEST_BASE_URL is not set: set it to the shopping-list app's address");
  return url.replace(/\/$/, "");
}

/** A name unique to this run, e.g. "Milk tb-e2e-1a2b3c4d". */
export function uniqueName(base: string): string {
  return `${base} ${TEST_ITEM_PREFIX}-${randomUUID().slice(0, 8)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${appUrl()}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return (await response.json()) as Item[];
}

/** Deletes every item with one of the given names. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  for (const item of await listItems(request)) {
    if (names.includes(item.name)) await request.delete(`${appUrl()}/api/items/${item.id}`);
  }
}
