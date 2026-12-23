import { randomUUID } from "node:crypto";
import { test as base, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { APIRequestContext } from "@playwright/test";
import { ItemsApi } from "./items-api";
import { ShoppingListPage } from "./shopping-list-page";

/** The address in the named variable; stops with an error naming it when it is unset. */
function requiredUrl(variable: string): string {
  const url = process.env[variable];
  if (!url) throw new Error(`${variable} is not set: give it the address of the running app`);
  return url.replace(/\/+$/, "");
}

type Fixtures = {
  itemsApi: ItemsApi;
  /** Makes an item name unique to this run; every item with a name made here is deleted when the test ends. */
  uniqueName: (product: string) => string;
  shoppingList: ShoppingListPage;
};

export const test = base.extend<Fixtures>({
  itemsApi: async ({ request }: { request: APIRequestContext }, use) => {
    await use(new ItemsApi(request, requiredUrl("SKYRAMP_TEST_BASE_URL")));
  },
  uniqueName: async ({ itemsApi }, use) => {
    const names: string[] = [];
    await use((product) => {
      const name = `${product} testbot-${randomUUID().slice(0, 8)}`;
      names.push(name);
      return name;
    });
    await itemsApi.removeNamed(names);
  },
  shoppingList: async ({ page }, use) => {
    await use(new ShoppingListPage(newSkyrampPlaywrightPage(page), requiredUrl("SKYRAMP_TEST_SERVICE_URL_UI")));
  },
});

export { expect };
