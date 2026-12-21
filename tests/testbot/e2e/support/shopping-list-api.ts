import { expect, type APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** The app's address, from SKYRAMP_TEST_BASE_URL; stops when it is unset rather than test a default address. */
export function appUrl(variable = "SKYRAMP_TEST_BASE_URL"): string {
  const url = process.env[variable];
  if (!url) throw new Error(`${variable} is not set: set it to the shopping list app's address`);
  return url.replace(/\/$/, "");
}

/** A tag that makes the names a test sends unique to this run. */
export function runTag(): string {
  return `tb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${appUrl()}/api/items`);
  expect(response.status()).toBe(200);
  return response.json();
}

/** Deletes each item the test made, by id; an id already gone is fine. */
export async function deleteItems(request: APIRequestContext, ids: number[]): Promise<void> {
  for (const id of ids) {
    const response = await request.delete(`${appUrl()}/api/items/${id}`);
    expect([204, 404]).toContain(response.status());
  }
}

/** Deletes every item whose name is one of `names` (for items made through the page, whose id the test never sees). */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  const items = await listItems(request);
  await deleteItems(
    request,
    items.filter((item) => names.includes(item.name)).map((item) => item.id),
  );
}
