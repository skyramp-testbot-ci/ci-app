import type { APIRequestContext } from "@playwright/test";

/** Reads an address from its variable; there is no default, so an unset one stops the test instead of testing the wrong place. */
export function requiredUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: it must give the shopping list app's address`);
  return value.replace(/\/+$/, "");
}

/** The shopping list API. */
export const apiUrl = (): string => requiredUrl("SKYRAMP_TEST_BASE_URL");

/** The shopping list pages. */
export const pagesUrl = (): string => requiredUrl("SKYRAMP_TEST_SERVICE_URL_UI");

export type Item = { id: number; name: string; qty: number };

/** Removes the items a test made, by id; an id already gone (404) is fine. */
export async function deleteItems(request: APIRequestContext, ids: number[]): Promise<void> {
  for (const id of ids) {
    const response = await request.delete(`${apiUrl()}/api/items/${id}`);
    if (response.status() !== 204 && response.status() !== 404) {
      throw new Error(`DELETE /api/items/${id} answered ${response.status()}`);
    }
  }
}

/** Removes every item whose name the test gave it. */
export async function deleteItemsNamed(request: APIRequestContext, name: string): Promise<void> {
  const items: Item[] = await (await request.get(`${apiUrl()}/api/items`)).json();
  await deleteItems(
    request,
    items.filter((item) => item.name === name).map((item) => item.id),
  );
}
