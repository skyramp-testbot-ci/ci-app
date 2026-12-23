import type { Locator, Page, Request } from "@playwright/test";
import { expect } from "@skyramp/skyramp";

/** The app's one page: the list, its total and the form that adds an item. */
export class ShoppingListPage {
  readonly heading: Locator;
  readonly rows: Locator;
  readonly total: Locator;
  readonly error: Locator;
  readonly name: Locator;
  readonly quantity: Locator;
  readonly add: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole("heading", { name: "Shopping list" });
    this.rows = page.getByTestId("items").getByRole("listitem");
    this.total = page.getByTestId("total");
    this.error = page.getByTestId("error");
    this.name = page.getByLabel("Name");
    this.quantity = page.getByLabel("Quantity");
    this.add = page.getByRole("button", { name: "Add" });
  }

  row(name: string): Locator {
    return this.rows.filter({ hasText: name });
  }

  async open(): Promise<void> {
    await this.untilListed(() => this.page.goto("/"));
  }

  async reload(): Promise<void> {
    await this.untilListed(() => this.page.reload());
  }

  /** Submits the form and returns the request it sent. */
  async addItem(name: string, quantity: number): Promise<Request> {
    await this.name.fill(name);
    await this.quantity.fill(String(quantity));
    const sent = this.page.waitForRequest((request) => request.method() === "POST" && request.url().endsWith("/api/items"));
    await this.add.click();
    return sent;
  }

  /** The number N in "Total items: N". */
  async readTotal(): Promise<number> {
    const text = await this.total.innerText();
    expect(text).toMatch(/^Total items: \d+$/);
    return Number(text.replace("Total items: ", ""));
  }

  /** The quantity at the end of each row's text, before its Remove button. */
  async rowQuantities(): Promise<number[]> {
    return (await this.rows.allTextContents()).map((text) => Number(text.match(/ × (\d+)\s*Remove$/)?.[1]));
  }

  /** The markup starts at "Total items: 0" with no rows, so wait until the items the page fetched are shown. */
  private async untilListed(navigate: () => Promise<unknown>): Promise<void> {
    const listed = this.page.waitForResponse(
      (response) => response.request().method() === "GET" && response.url().endsWith("/api/items"),
    );
    await navigate();
    const items = await (await listed).json();
    await expect(this.rows).toHaveCount(items.length);
  }
}

/** A row's text for this name and quantity: "× 4" does not match "× 40". */
export const rowText = (name: string, quantity: number): RegExp => new RegExp(`^${name} × ${quantity}(?!\\d)`);
