import { expect, type Locator, type Page } from "@playwright/test";
import { appUrl, type Item } from "./items-api";

/**
 * What "Total items" should read once an item named `name` with quantity `qty` is in the list: the quantities of the
 * other items the page fetched, plus `qty`. Other tests may add items at the same time, so only this item's part is fixed.
 */
export function expectedTotal(items: Item[], name: string, qty: number): string {
  const others = items.filter((i) => i.name !== name).reduce((sum, i) => sum + i.qty, 0);
  return `Total items: ${others + qty}`;
}

/** The shopping list page at /: its list, total, add form and error line. */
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
    this.nameInput = page.getByRole("textbox", { name: "Name" });
    this.qtyInput = page.getByRole("spinbutton", { name: "Quantity" });
    this.addButton = page.getByRole("button", { name: "Add" });
  }

  /** Waits for the page's next GET /api/items and returns the items it got. */
  async nextLoad(): Promise<Item[]> {
    const response = await this.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
    return response.json();
  }

  /** Opens / (or reloads it), waits until the page has drawn the list it fetched, and returns that list. */
  async open({ reload = false } = {}): Promise<Item[]> {
    // The list and total are filled in by GET /api/items after the page loads.
    const loaded = this.nextLoad();
    if (reload) await this.page.reload();
    else await this.page.goto(`${appUrl()}/`);
    const items = await loaded;
    await expect(this.items.getByRole("listitem")).toHaveCount(items.length);
    return items;
  }

  /** The list row of the item with this exact name. */
  row(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: `${name} ×` });
  }
}
