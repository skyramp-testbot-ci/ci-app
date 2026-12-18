// Shared helpers for the shopping list tests: the app's address, its items API and the list page.
import { expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Every item these tests create starts with this, so a leftover can be found and removed. */
export const NAME_PREFIX = "tb-";

/** The app's address, from SKYRAMP_TEST_BASE_URL; stops when it is unset rather than testing some default address. */
export function appUrl(): string {
  const url = process.env.SKYRAMP_TEST_BASE_URL;
  if (!url) throw new Error("SKYRAMP_TEST_BASE_URL is not set: point it at the shopping list app");
  return url.replace(/\/$/, "");
}

/** The pages' address, from SKYRAMP_TEST_SERVICE_URL_UI; stops when it is unset. */
export function pagesUrl(): string {
  const url = process.env.SKYRAMP_TEST_SERVICE_URL_UI;
  if (!url) throw new Error("SKYRAMP_TEST_SERVICE_URL_UI is not set: point it at the shopping list pages");
  return url.replace(/\/$/, "");
}

/** A name unique to this run, so a test finds its own item among others. */
export function uniqueName(base: string): string {
  return `${NAME_PREFIX}${base}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${appUrl()}/api/items`);
  expect(response.status()).toBe(200);
  return response.json();
}

/** Removes every item with one of these ids or names; ignores what is already gone. */
export async function removeItems(request: APIRequestContext, { ids = [], names = [] }: { ids?: number[]; names?: string[] }) {
  const toRemove = new Set(ids);
  if (names.length) {
    for (const item of await listItems(request)) if (names.includes(item.name)) toRemove.add(item.id);
  }
  for (const id of toRemove) await request.delete(`${appUrl()}/api/items/${id}`);
}

/** The shopping list page: its list, total, add form and error line. */
export class ShoppingListPage {
  readonly items: Locator;
  readonly total: Locator;
  readonly error: Locator;
  readonly nameInput: Locator;
  readonly qtyInput: Locator;
  readonly addButton: Locator;

  constructor(readonly page: Page) {
    this.items = page.getByTestId("items");
    this.total = page.getByTestId("total");
    this.error = page.getByTestId("error");
    this.nameInput = page.getByLabel("Name");
    this.qtyInput = page.getByLabel("Quantity");
    this.addButton = page.getByRole("button", { name: "Add" });
  }

  async open() {
    await this.page.goto(`${pagesUrl()}/`);
    // The seeded item is there once the list has loaded.
    await expect(this.items).toContainText("Apple");
  }

  /** The list entry of the item with this exact name. */
  entry(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: new RegExp(`^${escapeRegExp(name)} × \\d+`) });
  }

  async totalCount(): Promise<number> {
    const text = (await this.total.textContent()) ?? "";
    const match = text.match(/^Total items: (\d+)$/);
    if (!match) throw new Error(`unexpected total text: ${text}`);
    return Number(match[1]);
  }

  /** Quantities of the entries shown, other than the one with this name. */
  async otherQuantities(name: string): Promise<number> {
    const texts = await this.items.getByRole("listitem").allTextContents();
    let sum = 0;
    for (const text of texts) {
      const match = text.match(/^(.*) × (\d+)Remove$/);
      if (!match) throw new Error(`unexpected list entry: ${text}`);
      if (match[1] !== name) sum += Number(match[2]);
    }
    return sum;
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
