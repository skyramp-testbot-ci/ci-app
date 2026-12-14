import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** The app's address, read only from SKYRAMP_TEST_BASE_URL: no default, so a run never tests the wrong place. */
export function appUrl(): string {
  const url = process.env.SKYRAMP_TEST_BASE_URL;
  if (!url) throw new Error("SKYRAMP_TEST_BASE_URL is not set: set it to the shopping list app's address");
  return url.replace(/\/$/, "");
}

/** A name no other test or run uses, so a test finds and removes only what it made. */
export function uniqueName(base: string): string {
  return `${base}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${appUrl()}/api/items`);
  if (!response.ok()) throw new Error(`GET /api/items answered ${response.status()}`);
  return response.json();
}

/** Deletes every item with one of these names, so a test leaves the list as it found it. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  const items = await listItems(request);
  for (const item of items.filter((i) => names.includes(i.name))) {
    await request.delete(`${appUrl()}/api/items/${item.id}`);
  }
}
