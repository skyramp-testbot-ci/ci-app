import { randomUUID } from "node:crypto";
import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** The address in an environment variable; these tests have no default address to fall back on. */
export function urlFrom(variable: string): string {
  const url = process.env[variable];
  if (!url) throw new Error(`${variable} is not set: give it the address of the running shopping list app`);
  return url.replace(/\/$/, "");
}

export const itemsUrl = () => `${urlFrom("SKYRAMP_TEST_BASE_URL")}/api/items`;

/** A name no other item in the shared, in-memory list has. */
export const uniqueName = (product: string) => `${product}-e2e-${randomUUID()}`;

/** Deletes the items with these names, whatever quantity they were saved with. */
export async function removeItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  const items: Item[] = await (await request.get(itemsUrl())).json();
  for (const item of items.filter(({ name }) => names.includes(name))) {
    const response = await request.delete(`${itemsUrl()}/${item.id}`);
    if (!response.ok()) throw new Error(`could not delete item ${item.id}: ${response.status()}`);
  }
}
