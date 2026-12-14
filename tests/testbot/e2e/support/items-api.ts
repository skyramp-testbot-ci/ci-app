import { expect, type APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Reads an address from its variable; stops with an error naming it when unset. */
export function requireUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: point it at the running shopping list app`);
  return value.replace(/\/$/, "");
}

export const apiUrl = () => requireUrl("SKYRAMP_TEST_BASE_URL");
export const uiUrl = () => requireUrl("SKYRAMP_TEST_SERVICE_URL_UI");

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${apiUrl()}/api/items`);
  expect(response.status()).toBe(200);
  return response.json();
}

/** Deletes each item by id; an id already gone (404) is fine. */
export async function deleteItems(request: APIRequestContext, ids: number[]): Promise<void> {
  for (const id of ids) {
    const response = await request.delete(`${apiUrl()}/api/items/${id}`);
    expect([204, 404]).toContain(response.status());
  }
}
