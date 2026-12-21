// Page object for the shopping list page (/).
import { expect, type APIRequestContext, type Locator, type Page, type Response } from "@playwright/test";
import { expectedTotal, listItems, pagesUrl, type Item } from "./items-api";

export class ShoppingListPage {
  readonly total: Locator;
  readonly items: Locator;
  readonly error: Locator;
  readonly nameInput: Locator;
  readonly qtyInput: Locator;
  readonly addButton: Locator;

  constructor(readonly page: Page) {
    this.total = page.getByTestId("total");
    this.items = page.getByTestId("items");
    this.error = page.getByTestId("error");
    this.nameInput = page.getByLabel("Name");
    this.qtyInput = page.getByLabel("Quantity");
    this.addButton = page.getByRole("button", { name: "Add" });
  }

  /** Opens the page and waits until it has loaded the list (the Remove button of a listed item, or an empty list). */
  async open(): Promise<void> {
    const loaded = this.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
    await this.page.goto(`${pagesUrl()}/`);
    await loaded;
  }

  async reload(): Promise<void> {
    const loaded = this.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
    await this.page.reload();
    await loaded;
  }

  /** The number in "Total items: N". */
  async totalCount(): Promise<number> {
    const text = (await this.total.textContent()) ?? "";
    const match = text.match(/^Total items: (\d+)$/);
    if (!match) throw new Error(`total line reads "${text}", not "Total items: N"`);
    return Number(match[1]);
  }

  /** Fills Name and Quantity and clicks Add; returns the POST /api/items response it caused. */
  async add(name: string, qty: string): Promise<Response> {
    await this.nameInput.fill(name);
    await this.qtyInput.fill(qty);
    const posted = this.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    const reloaded = this.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
    await this.addButton.click();
    const response = await posted;
    await reloaded;
    return response;
  }

  /** The list row of the item with this name. */
  row(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: name });
  }

  /**
   * Retries until the total equals what it showed before (with listBefore listed) plus `qty`, the quantity entered
   * for the item named `name`, allowing for items other tests running at the same time add or remove.
   */
  async expectTotalAdds(request: APIRequestContext, before: number, listBefore: Item[], name: string, qty: number): Promise<void> {
    await expect
      .poll(async () => {
        const want = expectedTotal(before, listBefore, await listItems(request), name, qty);
        const shown = await this.total.textContent();
        return shown === `Total items: ${want}` ? "match" : `page shows "${shown}", expected "Total items: ${want}"`;
      })
      .toBe("match");
  }
}
