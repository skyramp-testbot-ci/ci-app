// What the shopping list tests share: the app's addresses, its items API, a named item that is removed afterwards,
// and the list page.
import { randomUUID } from "node:crypto";
import type { APIRequestContext, APIResponse, Locator, Page, Response } from "@playwright/test";
import { test as base, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";

export { expect };

export type Item = { id: number; name: string; qty: number };

function address(variable: string): string {
  const value = process.env[variable];
  if (!value) throw new Error(`${variable} is not set: give it the address of the app under test`);
  return value.replace(/\/+$/, "");
}

const itemsUrl = () => `${address("SKYRAMP_TEST_BASE_URL")}/api/items`;

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(itemsUrl());
  expect(response.status(), "GET /api/items status").toBe(200);
  return response.json();
}

export function postItem(request: APIRequestContext, item: { name: string; qty: number }): Promise<APIResponse> {
  return request.post(itemsUrl(), { data: item });
}

export const sumOfQuantities = (items: Item[]) => items.reduce((sum, item) => sum + item.qty, 0);

export class ShoppingListPage {
  readonly heading: Locator;
  readonly total: Locator;
  readonly items: Locator;
  readonly name: Locator;
  readonly quantity: Locator;
  readonly add: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { name: "Shopping list" });
    this.total = page.getByTestId("total");
    this.items = page.getByTestId("items");
    this.name = page.getByLabel("Name");
    this.quantity = page.getByLabel("Quantity");
    this.add = page.getByRole("button", { name: "Add", exact: true });
    this.error = page.getByTestId("error");
  }

  async open() {
    await this.page.goto(`${address("SKYRAMP_TEST_SERVICE_URL_UI")}/`);
  }

  async reload() {
    await this.page.reload();
  }

  row(itemName: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: itemName });
  }

  /** Clicks Add and returns the answer to the request it sent. */
  async submit(): Promise<Response> {
    const answered = this.page.waitForResponse(
      (response) => response.request().method() === "POST" && new URL(response.url()).pathname === "/api/items",
    );
    await this.add.click();
    return answered;
  }
}

/** A row's text for this name and quantity; the row's text goes on with its Remove button. */
export const rowText = (itemName: string, qty: number) => new RegExp(`${itemName} × ${qty}(?!\\d)`);

type Fixtures = { itemPrefix: string; itemName: string; shoppingList: ShoppingListPage };

export const test = base.extend<Fixtures>({
  itemPrefix: ["Milk", { option: true }],

  // A name no other run uses. Every item saved under it is deleted when the test ends, passed or failed.
  itemName: async ({ request, itemPrefix }, use) => {
    const name = `${itemPrefix} ${randomUUID()}`;
    await use(name);
    for (const item of (await listItems(request)).filter((candidate) => candidate.name === name)) {
      const response = await request.delete(`${itemsUrl()}/${item.id}`);
      expect(response.status(), `DELETE /api/items/${item.id} status`).toBe(204);
    }
  },

  shoppingList: async ({ page }, use) => {
    await use(new ShoppingListPage(newSkyrampPlaywrightPage(page)));
  },
});
