// Page object for the shopping list page (/).
import type { Locator, Page } from "@playwright/test";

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

  /** The list entry for the item with this name. */
  entry(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: name });
  }

  /** The number the "Total items: N" line shows. */
  async totalCount(): Promise<number> {
    const text = (await this.total.textContent()) ?? "";
    const match = text.match(/^Total items: (\d+)$/);
    if (!match) throw new Error(`Total line reads "${text}", not "Total items: N"`);
    return Number(match[1]);
  }
}
