import type { Locator, Page } from "@playwright/test";
import { pagesUrl } from "./items";

/** The shopping list page at /: its list, total, add form and error text. */
export class ShoppingListPage {
  readonly items: Locator;
  readonly total: Locator;
  readonly nameInput: Locator;
  readonly quantityInput: Locator;
  readonly addButton: Locator;
  readonly error: Locator;

  constructor(readonly page: Page) {
    this.items = page.getByTestId("items");
    this.total = page.getByTestId("total");
    this.nameInput = page.getByLabel("Name");
    this.quantityInput = page.getByLabel("Quantity");
    this.addButton = page.getByRole("button", { name: "Add" });
    this.error = page.getByTestId("error");
  }

  /** Opens / and waits for the list to load (Apple is there from the app's start data). */
  async open(): Promise<void> {
    await this.page.goto(`${pagesUrl()}/`);
    await this.items.getByRole("listitem").filter({ hasText: "Apple" }).waitFor();
  }

  /** The list row of the item with this name. */
  row(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: name });
  }

  /** What a row reads for an item shown with this quantity (its Remove button's text follows). */
  static rowText(name: string, qty: number): RegExp {
    return new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} × ${qty}\\s*Remove$`);
  }

  /** The number the total line shows. */
  async totalCount(): Promise<number> {
    const text = (await this.total.textContent()) ?? "";
    const match = text.match(/^Total items: (\d+)$/);
    if (!match) throw new Error(`total reads "${text}"`);
    return Number(match[1]);
  }
}
