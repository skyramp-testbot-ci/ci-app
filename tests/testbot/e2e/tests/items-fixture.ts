import { randomUUID } from "node:crypto";
import type { APIResponse } from "@playwright/test";
import { expect, test as base } from "@skyramp/skyramp";

export type Item = { id: number; name: string; qty: number };

/** The shopping list API, and the names a test gives the items it adds. */
export type Items = {
  /** A name no other test or run uses. The item that gets it is removed when the test ends. */
  uniqueName(label: string): string;
  post(body: { name: string; qty: number }): Promise<APIResponse>;
  get(): Promise<APIResponse>;
};

/** The app's address, only from its variable: a default could quietly test the wrong place. */
export function appUrl(): string {
  const url = process.env.SKYRAMP_TEST_BASE_URL;
  if (!url) throw new Error("Set SKYRAMP_TEST_BASE_URL to the address of the app under test");
  return url.replace(/\/$/, "");
}

export const test = base.extend<{ items: Items }>({
  items: async ({ request }, use) => {
    const endpoint = `${appUrl()}/api/items`;
    const names = new Set<string>();

    await use({
      uniqueName(label) {
        const name = `${label} testbot-${randomUUID().slice(0, 8)}`;
        names.add(name);
        return name;
      },
      post: (body) => request.post(endpoint, { data: body }),
      get: () => request.get(endpoint),
    });

    // By name, so an item is removed even when its test stopped before reading its id.
    const listed: Item[] = await (await request.get(endpoint)).json();
    for (const item of listed.filter(({ name }) => names.has(name))) {
      expect((await request.delete(`${endpoint}/${item.id}`)).status(), `removing ${item.name}`).toBe(204);
    }
  },
});

export { expect };
