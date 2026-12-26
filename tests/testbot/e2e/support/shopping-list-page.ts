import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Locator, Page } from "@playwright/test";
import { addressFrom } from "./shopping-list-items";

/** The shopping list page: the items, their total and the form that adds one. */
export class ShoppingListPage {
  readonly page: Page;
  readonly items: Locator;
  readonly total: Locator;
  readonly error: Locator;
  readonly name: Locator;
  readonly quantity: Locator;
  readonly addButton: Locator;

  constructor(page: Page) {
    this.page = newSkyrampPlaywrightPage(page);
    this.items = this.page.getByTestId("items");
    this.total = this.page.getByTestId("total");
    this.error = this.page.getByTestId("error");
    this.name = this.page.getByRole("textbox", { name: "Name" });
    this.quantity = this.page.getByRole("spinbutton", { name: "Quantity" });
    this.addButton = this.page.getByRole("button", { name: "Add" });
  }

  /** Opens the page and waits for the list, which the page loads after it is shown. */
  async open() {
    await this.page.goto(`${addressFrom("SKYRAMP_TEST_SERVICE_URL_UI")}/`);
    await this.row("Apple").waitFor();
  }

  row(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: name });
  }

  /** The number in "Total items: N". The page sets it together with the rows, so read it once a row is shown. */
  async totalCount(): Promise<number> {
    const text = (await this.total.textContent()) ?? "";
    const count = /^Total items: (\d+)$/.exec(text.trim());
    if (!count) throw new Error(`no total in "${text}"`);
    return Number(count[1]);
  }

  /** Adds an item through the form, checks the request the form sent, and waits for the item's row. */
  async add(name: string, quantity: number) {
    await this.name.fill(name);
    await this.quantity.fill(String(quantity));
    const added = this.page.waitForResponse(
      (response) => new URL(response.url()).pathname === "/api/items" && response.request().method() === "POST",
    );
    await this.addButton.click();
    checkRequestPayload((await added).request().postDataJSON(), { name, qty: quantity });
    await this.row(name).waitFor();
  }
}

/** The text a row shows for an item: "Milk × 2", and not "Milk × 20". */
export function rowText(name: string, quantity: number): RegExp {
  return new RegExp(`${name} × ${quantity}(?!\\d)`);
}
