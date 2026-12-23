// What the shopping list tests share: the app's addresses, its items API, and its page.
import { randomUUID } from "node:crypto";
import { expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

function requiredUrl(variable: string): string {
  const url = process.env[variable];
  if (!url) throw new Error(`${variable} is not set: set it to the address of the running shopping list app`);
  return url.replace(/\/+$/, "");
}

const itemsUrl = () => `${requiredUrl("SKYRAMP_TEST_BASE_URL")}/api/items`;

/** A name no other item has. It starts with the prefix, so a test can find and remove what it made. */
export const uniqueName = (prefix: string) => `${prefix}${randomUUID()}`;

export const addItem = (request: APIRequestContext, name: string, qty: number) =>
  request.post(itemsUrl(), { data: { name, qty } });

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(itemsUrl());
  expect(response.status(), "GET /api/items status").toBe(200);
  return response.json();
}

/** Removes every item whose name starts with the prefix, whether or not the test got as far as learning its id. */
export async function deleteItemsNamed(request: APIRequestContext, prefix: string): Promise<void> {
  for (const item of (await listItems(request)).filter(({ name }) => name.startsWith(prefix))) {
    const response = await request.delete(`${itemsUrl()}/${item.id}`);
    expect(response.status(), `DELETE item ${item.id} status`).toBe(204);
  }
}

/** The one page of the app: the list, its total and the form that adds an item. */
export class ShoppingListPage {
  readonly items: Locator;
  readonly total: Locator;
  readonly error: Locator;
  readonly name: Locator;
  readonly quantity: Locator;
  readonly add: Locator;

  constructor(private readonly page: Page) {
    this.items = page.getByTestId("items");
    this.total = page.getByTestId("total");
    this.error = page.getByTestId("error");
    this.name = page.getByRole("textbox", { name: "Name" });
    this.quantity = page.getByRole("spinbutton", { name: "Quantity" });
    this.add = page.getByRole("button", { name: "Add" });
  }

  /** Opens the page and waits for the item the app starts with, so the list and its total have loaded. */
  async open(): Promise<void> {
    await this.page.goto(`${requiredUrl("SKYRAMP_TEST_SERVICE_URL_UI")}/`);
    await expect(this.row("Apple × 3")).toBeVisible();
  }

  row(text: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: text });
  }

  /** The number the page shows in "Total items: N". */
  async readTotal(): Promise<number> {
    await expect(this.total).toHaveText(/^Total items: \d+$/);
    return Number((await this.total.innerText()).replace("Total items: ", ""));
  }

  /** Clicks Add and returns the body of the request that saves the item. */
  async submit(): Promise<unknown> {
    const saved = this.page.waitForRequest(
      (request) => request.method() === "POST" && new URL(request.url()).pathname === "/api/items",
    );
    await this.add.click();
    return (await saved).postDataJSON();
  }
}

/** A row's whole text for this name and quantity: "× 2" does not match "× 25". The row also holds its Remove button. */
export const rowText = (name: string, qty: number) => new RegExp(`^${name} × ${qty}\\s*Remove$`);
