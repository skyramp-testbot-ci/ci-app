// Shared helpers for the shopping list tests: the app's address, its items API, and a page object for "/".
import { expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** The app's address, from SKYRAMP_TEST_BASE_URL; there is no default, so an unset variable stops the test. */
export function appUrl(): string {
  const url = process.env.SKYRAMP_TEST_BASE_URL;
  if (!url) throw new Error("SKYRAMP_TEST_BASE_URL is not set: it must give the shopping list app's address");
  return url.replace(/\/$/, "");
}

/** The pages' address, from SKYRAMP_TEST_SERVICE_URL_UI; there is no default, so an unset variable stops the test. */
export function pagesUrl(): string {
  const url = process.env.SKYRAMP_TEST_SERVICE_URL_UI;
  if (!url) throw new Error("SKYRAMP_TEST_SERVICE_URL_UI is not set: it must give the shopping list pages' address");
  return url.replace(/\/$/, "");
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${appUrl()}/api/items`);
  expect(response.status()).toBe(200);
  return response.json();
}

/** Deletes the items with these ids; one already gone (404) is fine. */
export async function deleteItems(request: APIRequestContext, ids: number[]): Promise<void> {
  for (const id of ids) {
    const response = await request.delete(`${appUrl()}/api/items/${id}`);
    expect([204, 404]).toContain(response.status());
  }
}

/** The shopping list page at "/". */
export class ShoppingListPage {
  readonly list: Locator;
  readonly total: Locator;
  readonly error: Locator;
  readonly name: Locator;
  readonly quantity: Locator;
  readonly add: Locator;

  constructor(readonly page: Page) {
    this.list = page.getByTestId("items");
    this.total = page.getByTestId("total");
    this.error = page.getByTestId("error");
    this.name = page.getByRole("textbox", { name: "Name" });
    this.quantity = page.getByRole("spinbutton", { name: "Quantity" });
    this.add = page.getByRole("button", { name: "Add" });
  }

  async open(): Promise<void> {
    await this.page.goto(`${pagesUrl()}/`);
    // The list has loaded once the seeded Apple row is in it.
    await expect(this.rows("Apple")).toHaveCount(1);
  }

  /** The rows whose item is named exactly `name`. */
  rows(name: string): Locator {
    return this.list.getByRole("listitem").filter({ hasText: new RegExp(`^${escapeRegExp(name)} × \\d+`) });
  }

  /** The number "Total items" shows. */
  async totalCount(): Promise<number> {
    await expect(this.total).toHaveText(/^Total items: \d+$/);
    return Number((await this.total.textContent())!.replace("Total items: ", ""));
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
