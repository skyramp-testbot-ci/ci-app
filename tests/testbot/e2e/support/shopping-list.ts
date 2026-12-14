// Shared by the shopping-list tests: where the app is, its items API, and the list page.
import { expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Reads an address from its variable; stops with an error naming it when it is unset. */
export function requireUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: it must give the address of the shopping-list app`);
  return value.replace(/\/$/, "");
}

export const apiUrl = () => requireUrl("SKYRAMP_TEST_BASE_URL");
export const uiUrl = () => requireUrl("SKYRAMP_TEST_SERVICE_URL_UI");

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${apiUrl()}/api/items`);
  expect(response.status()).toBe(200);
  return response.json();
}

/** Deletes each item by id; one already gone (404) is fine. */
export async function deleteItems(request: APIRequestContext, ids: number[]): Promise<void> {
  for (const id of ids) {
    const response = await request.delete(`${apiUrl()}/api/items/${id}`);
    expect([204, 404]).toContain(response.status());
  }
}

/** A name unique to this run, so a test finds its own item among others. */
export const uniqueName = (base: string) => `${base} ${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

export class ShoppingListPage {
  readonly items: Locator;
  readonly total: Locator;
  readonly error: Locator;
  readonly nameInput: Locator;
  readonly quantityInput: Locator;
  readonly addButton: Locator;

  constructor(readonly page: Page) {
    this.items = page.getByTestId("items");
    this.total = page.getByTestId("total");
    this.error = page.getByTestId("error");
    this.nameInput = page.getByLabel("Name");
    this.quantityInput = page.getByLabel("Quantity");
    this.addButton = page.getByRole("button", { name: "Add" });
  }

  async open(): Promise<void> {
    const loaded = this.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
    await this.page.goto(`${uiUrl()}/`);
    await loaded;
  }

  row(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: name });
  }

  /** The total the page shows, as a number. */
  async totalValue(): Promise<number> {
    const text = (await this.total.textContent()) ?? "";
    const match = text.match(/^Total items: (\d+)$/);
    if (!match) throw new Error(`unexpected total text: ${text}`);
    return Number(match[1]);
  }

  /** The quantities shown in every row except the one with `name`, summed. */
  async otherRowsQty(name: string): Promise<number> {
    const texts = await this.items.getByRole("listitem").allTextContents();
    return texts
      .filter((t) => !t.includes(name))
      .reduce((sum, t) => sum + Number(t.match(/× (\d+)/)?.[1] ?? 0), 0);
  }
}
