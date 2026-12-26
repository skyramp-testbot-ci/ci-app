import { test as base, uniqueSuffix } from "@skyramp/skyramp";
import type { APIRequestContext } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** The address in the named variable; the tests have no default, so they never run against the wrong app. */
export function addressFrom(variable: string): string {
  const address = process.env[variable];
  if (!address) throw new Error(`${variable} is not set: give it the address of the running app`);
  return address.replace(/\/$/, "");
}

const itemsUrl = () => `${addressFrom("SKYRAMP_TEST_SERVICE_URL_WEB")}/api/items`;

export function postItem(request: APIRequestContext, item: { name: string; qty: number }) {
  return request.post(itemsUrl(), { data: item });
}

export function getItems(request: APIRequestContext) {
  return request.get(itemsUrl());
}

/**
 * `newItemName("Milk")` gives a name no other test or run uses. Every item added under a name it gave is deleted
 * when the test ends, passed or failed.
 */
export const test = base.extend<{ newItemName: (label: string) => string }>({
  newItemName: async ({ request }, use) => {
    const names: string[] = [];
    await use((label) => {
      const name = uniqueSuffix(label);
      names.push(name);
      return name;
    });
    if (names.length === 0) return;
    const items: Item[] = await (await getItems(request)).json();
    for (const item of items.filter(({ name }) => names.includes(name))) {
      const response = await request.delete(`${itemsUrl()}/${item.id}`);
      if (!response.ok()) throw new Error(`could not delete ${item.name}: ${response.status()}`);
    }
  },
});
