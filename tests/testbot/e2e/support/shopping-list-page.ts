import type { Locator, Page, Request, Response } from "@playwright/test";

const isItemsCall = (response: Response, method: string) =>
  new URL(response.url()).pathname === "/api/items" && response.request().method() === method;

/** The app's one page: the list, its total and the add form. */
export class ShoppingListPage {
  readonly heading: Locator;
  readonly items: Locator;
  readonly total: Locator;
  readonly error: Locator;
  readonly name: Locator;
  readonly quantity: Locator;
  readonly addButton: Locator;

  constructor(
    private readonly page: Page,
    private readonly baseUrl: string,
  ) {
    this.heading = page.getByRole("heading", { name: "Shopping list" });
    this.items = page.getByTestId("items");
    this.total = page.getByTestId("total");
    this.error = page.getByTestId("error");
    this.name = page.getByLabel("Name");
    this.quantity = page.getByLabel("Quantity");
    this.addButton = page.getByRole("button", { name: "Add", exact: true });
  }

  /** Opens the page and waits until the API has answered with the list. */
  async open(): Promise<void> {
    const listed = this.page.waitForResponse((response) => isItemsCall(response, "GET"));
    await this.page.goto(`${this.baseUrl}/`);
    await listed;
  }

  async reload(): Promise<void> {
    const listed = this.page.waitForResponse((response) => isItemsCall(response, "GET"));
    await this.page.reload();
    await listed;
  }

  /** The row of the item with this name. */
  row(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: name });
  }

  /** Fills the form, clicks Add and returns the request the page sent. */
  async add(name: string, quantity: number): Promise<Request> {
    await this.name.fill(name);
    await this.quantity.fill(String(quantity));
    const added = this.page.waitForResponse((response) => isItemsCall(response, "POST"));
    await this.addButton.click();
    return (await added).request();
  }

  /**
   * How much of the shown total is not accounted for by the other rows, so what this item adds to it. The rows and the
   * total are read together, so an item another client adds or removes between two reads cannot skew it.
   */
  async countedInTotal(name: string): Promise<number> {
    const texts = await this.total.or(this.items.getByRole("listitem")).allTextContents();
    const totalText = /^Total items: (\d+)$/;
    const total = Number(texts.map((text) => text.match(totalText)?.[1]).find(Boolean) ?? NaN);
    const others = texts.filter((text) => !totalText.test(text) && !text.startsWith(`${name} ×`));
    return others.reduce((left, row) => left - Number(row.match(/× (\d+)Remove$/)?.[1] ?? NaN), total);
  }
}
