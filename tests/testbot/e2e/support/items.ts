import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Reads an address from its variable; stops with an error naming it when it is unset. */
export function requireUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: point it at the shopping list app`);
  return value.replace(/\/$/, "");
}

/** The app's API address. */
export const apiUrl = (): string => requireUrl("SKYRAMP_TEST_SERVICE_URL_WEB");

/** The app's pages address. */
export const pagesUrl = (): string => requireUrl("SKYRAMP_TEST_SERVICE_URL_WEB");

/** A name no other run or test uses, so a test finds its own item by it. */
export const uniqueName = (base: string): string =>
  `${base}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${apiUrl()}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return response.json();
}

/** Deletes every item with this exact name; used by tests to remove what they added. */
export async function deleteItemsNamed(request: APIRequestContext, name: string): Promise<void> {
  for (const item of (await listItems(request)).filter((i) => i.name === name)) {
    await request.delete(`${apiUrl()}/api/items/${item.id}`);
  }
}
