// Items of the shopping list, as the tests create, find and remove them through the API.
import { randomUUID } from "node:crypto";
import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** The address a variable gives; the package has no default address, so an unset one stops the test. */
export function addressFrom(variable: string): string {
  const url = process.env[variable];
  if (!url) throw new Error(`${variable} is not set: give it the address of the app under test`);
  return url.replace(/\/+$/, "");
}

const itemsUrl = () => `${addressFrom("SKYRAMP_TEST_SERVICE_URL_WEB")}/api/items`;

/** A name no other test or run uses: the app keeps every item in memory, shared by all tests. */
export const uniqueName = (label: string) => `${label} e2e-${randomUUID()}`;

export const postItem = (request: APIRequestContext, body: { name: string; qty: number }) =>
  request.post(itemsUrl(), { data: body });

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(itemsUrl());
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return response.json();
}

/** Deletes the items with these names, whether or not the test got as far as adding them. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  for (const item of await listItems(request)) {
    if (!names.includes(item.name)) continue;
    const response = await request.delete(`${itemsUrl()}/${item.id}`);
    if (response.status() !== 204) throw new Error(`DELETE /api/items/${item.id} answered ${response.status()}`);
  }
}
