import type { Locator, Page } from "@playwright/test";
import { expect } from "@skyramp/skyramp";

/** The shopping list page: the items, their total and the form that adds one. */
export class ShoppingListPage {
  readonly heading: Locator;
  readonly total: Locator;
  readonly error: Locator;
  private readonly items: Locator;
  private readonly name: Locator;
  private readonly quantity: Locator;
  private readonly addButton: Locator;

  constructor(
    private readonly page: Page,
    private readonly baseUrl: string,
  ) {
    this.heading = page.getByRole("heading", { name: "Shopping list" });
    this.total = page.getByTestId("total");
    this.error = page.getByTestId("error");
    this.items = page.getByTestId("items");
    this.name = page.getByLabel("Name");
    this.quantity = page.getByLabel("Quantity");
    this.addButton = page.getByRole("button", { name: "Add" });
  }

  async open() {
    await this.page.goto(`${this.baseUrl}/`);
  }

  async reload() {
    await this.page.reload();
  }

  row(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: name });
  }

  /** The whole text of an item's row, which ends with its Remove button's label. */
  rowText(name: string, qty: number): string {
    return `${name} × ${qty}Remove`;
  }

  /** The number shown in "Total items: N". The page starts at 0, so wait for a row before reading it. */
  async readTotal(): Promise<number> {
    await expect(this.total).toHaveText(/^Total items: \d+$/);
    return Number((await this.total.textContent())!.replace("Total items: ", ""));
  }

  /** Adds an item through the form and returns the request body the page sent. */
  async add(name: string, qty: number): Promise<unknown> {
    await this.name.fill(name);
    await this.quantity.fill(String(qty));
    const answered = this.page.waitForResponse(
      (response) => response.request().method() === "POST" && new URL(response.url()).pathname === "/api/items",
    );
    await this.addButton.click();
    return (await answered).request().postDataJSON();
  }
}
