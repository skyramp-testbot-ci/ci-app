import { randomUUID } from "node:crypto";
import { test as base, type APIRequestContext } from "@playwright/test";
import { expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { ShoppingListPage } from "../pages/shopping-list-page";

export { expect };

export type Item = { id: number; name: string; qty: number };

/** The app's address, which only the environment gives. */
function appUrl(): string {
  const url = process.env.SKYRAMP_TEST_BASE_URL;
  if (!url) throw new Error("Set SKYRAMP_TEST_BASE_URL to the address of the running shopping list app");
  return url.replace(/\/$/, "");
}

/** The shopping list's JSON API. */
export class ItemsApi {
  constructor(private readonly request: APIRequestContext) {}

  add(item: { name: string; qty: number }) {
    return this.request.post(`${appUrl()}/api/items`, { data: item });
  }

  list() {
    return this.request.get(`${appUrl()}/api/items`);
  }

  remove(id: number) {
    return this.request.delete(`${appUrl()}/api/items/${id}`);
  }
}

type Fixtures = {
  itemsApi: ItemsApi;
  /** Gives a name no other item has; every item added under it is deleted when the test ends. */
  uniqueName: (label: string) => string;
  shoppingList: ShoppingListPage;
};

export const test = base.extend<Fixtures>({
  itemsApi: async ({ request }, use) => {
    await use(new ItemsApi(request));
  },

  uniqueName: async ({ itemsApi }, use) => {
    const names = new Set<string>();
    await use((label) => {
      const name = `Testbot ${label} ${randomUUID()}`;
      names.add(name);
      return name;
    });
    if (names.size === 0) return;
    const items: Item[] = await (await itemsApi.list()).json();
    for (const item of items.filter(({ name }) => names.has(name))) {
      expect((await itemsApi.remove(item.id)).status(), `deleting ${item.name}`).toBe(204);
    }
  },

  shoppingList: async ({ page }, use) => {
    await use(new ShoppingListPage(newSkyrampPlaywrightPage(page), appUrl()));
  },
});
