// Shared by the shopping-list tests: where the app is, the items API, and a page object for the list page.
import { expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Reads an address from its variable; the package also runs outside Testbot, so an unset one is an error. */
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: point it at the shopping list app`);
  return value.replace(/\/$/, "");
}

/** The app's JSON API. */
export const apiUrl = (): string => required("SKYRAMP_TEST_SERVICE_URL_WEB");
/** The app's pages. */
export const uiUrl = (): string => required("SKYRAMP_TEST_SERVICE_URL_WEB");

/** A name unique to this run, so a test finds only what it made. */
export const uniqueName = (base: string): string =>
  `${base}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${apiUrl()}/api/items`);
  expect(response.status()).toBe(200);
  return response.json();
}

/** Deletes every item with one of these names; a test calls it when it ends, passed or failed. */
export async function deleteItemsNamed(request: APIRequestContext, names: string[]): Promise<void> {
  if (names.length === 0) return;
  const items = await listItems(request);
  for (const item of items.filter((i) => names.includes(i.name))) {
    await request.delete(`${apiUrl()}/api/items/${item.id}`);
  }
}

/** The shopping list page at /. */
export class ShoppingListPage {
  readonly total: Locator;
  readonly items: Locator;
  readonly error: Locator;
  readonly nameInput: Locator;
  readonly quantityInput: Locator;
  readonly addButton: Locator;

  constructor(readonly page: Page) {
    this.total = page.getByTestId("total");
    this.items = page.getByTestId("items");
    this.error = page.getByTestId("error");
    this.nameInput = page.getByLabel("Name");
    this.quantityInput = page.getByLabel("Quantity");
    this.addButton = page.getByRole("button", { name: "Add" });
  }

  /** Opens the page and waits for the list to load (the seed item Apple × 3 is shown). */
  async open(): Promise<void> {
    await this.page.goto(`${uiUrl()}/`);
    await expect(this.items).toContainText("Apple × 3");
  }

  /** The list line for an item, found by its name. */
  line(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: name });
  }

  /** The number shown after "Total items: ". */
  async totalCount(): Promise<number> {
    const text = (await this.total.textContent()) ?? "";
    const match = text.match(/^Total items: (\d+)$/);
    expect(match, `total text "${text}"`).not.toBeNull();
    return Number(match![1]);
  }
}
