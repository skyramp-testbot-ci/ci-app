import { test as base, type APIResponse } from "@playwright/test";
import { uniqueSuffix } from "@skyramp/skyramp";

export type Item = { id: number; name: string; qty: number };

/** The address in the environment variable `name`; there is no default, so a run never tests the wrong place. */
export function addressFrom(name: string): string {
  const address = process.env[name];
  if (!address) throw new Error(`${name} is not set: give it the address of the running shopping list app`);
  return address.replace(/\/$/, "");
}

export type ShoppingListApi = {
  /** A name no other test uses. Every item with a name given out here is removed when the test ends. */
  uniqueName(label: string): string;
  add(name: string, qty: number): Promise<APIResponse>;
  list(): Promise<APIResponse>;
};

export const test = base.extend<{ api: ShoppingListApi }>({
  api: async ({ request }, use) => {
    const itemsUrl = `${addressFrom("SKYRAMP_TEST_BASE_URL")}/api/items`;
    const names = new Set<string>();

    await use({
      uniqueName(label) {
        const name = uniqueSuffix(label);
        names.add(name);
        return name;
      },
      add: (name, qty) => request.post(itemsUrl, { data: { name, qty } }),
      list: () => request.get(itemsUrl),
    });

    const items: Item[] = await (await request.get(itemsUrl)).json();
    for (const item of items.filter(({ name }) => names.has(name))) {
      await request.delete(`${itemsUrl}/${item.id}`);
    }
  },
});
