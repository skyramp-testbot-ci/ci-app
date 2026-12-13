import { expect, type Locator, type Page } from "@playwright/test";
import { pagesUrl } from "./shopping-list";

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The shopping list page at "/": the list, its total line, the add form and its error line. */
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

  async open() {
    await this.page.goto(`${pagesUrl()}/`);
    await expect(this.row("Apple")).toBeVisible();
  }

  /** The list row of the item with this name. */
  row(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: new RegExp(`^${escapeRegExp(name)} × \\d+`) });
  }

  /** Text a row starts with for this name and quantity ("Milk × 2"), not matching "Milk × 20". */
  rowText(name: string, qty: number): RegExp {
    return new RegExp(`^${escapeRegExp(name)} × ${qty}(?!\\d)`);
  }

  /** The sum of the quantities the list shows, leaving out the rows with these names. */
  async shownQuantityExcept(names: string[]): Promise<number> {
    let sum = 0;
    for (const text of await this.items.getByRole("listitem").allTextContents()) {
      const match = text.match(/^(.*) × (\d+)/);
      if (!match) throw new Error(`list row not in "name × qty" form: ${text}`);
      if (!names.includes(match[1])) sum += Number(match[2]);
    }
    return sum;
  }

  /**
   * Checks the total line reads the other rows' quantities plus `ownQty`. Other tests may add items to the same app at
   * the same time, so the previous total is read from the rows shown beside ours, in the same retry.
   */
  async expectTotalIsOthersPlus(ownNames: string[], ownQty: number, soft = false) {
    const check = async () => {
      const others = await this.shownQuantityExcept(ownNames);
      expect(await this.total.textContent()).toBe(`Total items: ${others + ownQty}`);
    };
    await (soft ? expect.soft(check) : expect(check)).toPass({ timeout: 5000 });
  }
}
