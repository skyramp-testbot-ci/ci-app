import { test as base, type APIRequestContext, type APIResponse } from "@playwright/test";
import { expect, newSkyrampPlaywrightPage, uniqueSuffix } from "@skyramp/skyramp";
import { ShoppingListPage } from "./shopping-list-page";

export type Item = { id: number; name: string; qty: number };

function requiredUrl(variable: string): string {
  const url = process.env[variable];
  if (!url) throw new Error(`Set ${variable} to the address of the running app`);
  return url.replace(/\/$/, "");
}

/** The items API. */
export class ItemsApi {
  private readonly url = `${requiredUrl("SKYRAMP_TEST_BASE_URL")}/api/items`;

  constructor(private readonly request: APIRequestContext) {}

  add(name: string, qty: number): Promise<APIResponse> {
    return this.request.post(this.url, { data: { name, qty } });
  }

  async list(): Promise<Item[]> {
    const response = await this.request.get(this.url);
    expect(response.status()).toBe(200);
    return response.json();
  }

  remove(id: number): Promise<APIResponse> {
    return this.request.delete(`${this.url}/${id}`);
  }
}

type Fixtures = {
  api: ItemsApi;
  /** Gives a name no other run uses; the items with the names it gave are removed when the test ends. */
  uniqueName: (product: string) => string;
  shoppingList: ShoppingListPage;
};

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => {
    await use(new ItemsApi(request));
  },
  uniqueName: async ({ api }, use) => {
    const names = new Set<string>();
    await use((product) => {
      const name = uniqueSuffix(product);
      names.add(name);
      return name;
    });
    for (const item of await api.list()) {
      if (names.has(item.name)) expect((await api.remove(item.id)).status()).toBe(204);
    }
  },
  baseURL: async ({}, use) => {
    await use(requiredUrl("SKYRAMP_TEST_SERVICE_URL_UI"));
  },
  shoppingList: async ({ page }, use) => {
    await use(new ShoppingListPage(newSkyrampPlaywrightPage(page)));
  },
});

export { expect };
