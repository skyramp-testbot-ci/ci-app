import type { Locator, Page } from "@playwright/test";
import { checkRequestPayload, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { addressFrom, type Item } from "./shopping-list";

export class ShoppingListPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly name: Locator;
  readonly quantity: Locator;
  readonly addButton: Locator;
  readonly total: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    this.page = newSkyrampPlaywrightPage(page);
    this.heading = this.page.getByRole("heading", { name: "Shopping list" });
    this.name = this.page.getByLabel("Name", { exact: true });
    this.quantity = this.page.getByLabel("Quantity");
    this.addButton = this.page.getByRole("button", { name: "Add", exact: true });
    this.total = this.page.getByTestId("total");
    this.error = this.page.getByTestId("error");
  }

  row(name: string): Locator {
    return this.page.getByTestId("items").getByRole("listitem").filter({ hasText: name });
  }

  /** Opens the page and returns the total it shows once the list has loaded. */
  async open(): Promise<number> {
    const listed = this.page.waitForResponse(
      (response) => response.request().method() === "GET" && new URL(response.url()).pathname === "/api/items",
    );
    await this.page.goto(`${addressFrom("SKYRAMP_TEST_SERVICE_URL_UI")}/`);
    const items: Item[] = await (await listed).json();
    const total = items.reduce((sum, item) => sum + item.qty, 0);
    await expect(this.total).toHaveText(`Total items: ${total}`);
    return total;
  }

  /** Clicks Add and checks that the page sends the item to the API and that it is accepted. */
  async submit(expected: { name: string; qty: number }): Promise<void> {
    const added = this.page.waitForResponse(
      (response) => response.request().method() === "POST" && new URL(response.url()).pathname === "/api/items",
    );
    await this.addButton.click();
    const response = await added;
    checkRequestPayload(response.request().postDataJSON(), expected);
    expect(response.status()).toBe(201);
  }
}

/** Matches "<name> × <qty>" in a row, which also holds a Remove button; "× 4" does not match "× 40". */
export function rowText(name: string, qty: number): RegExp {
  return new RegExp(`${name} × ${qty}(?!\\d)`);
}
