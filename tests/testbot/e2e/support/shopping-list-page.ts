// Page object for the shopping list page (/).
import type { Locator, Page, Response } from "@playwright/test";
import { pageUrl, type Item } from "./shopping-list-api";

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

  /** The list line for an item, found by its name. */
  line(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: name });
  }

  /** Opens the page and returns the item list it loaded and shows. */
  async open(): Promise<Item[]> {
    const loaded = this.listLoaded();
    await this.page.goto(`${pageUrl()}/`);
    return loaded;
  }

  /** Resolves with the list the page reads next from GET /api/items. */
  async listLoaded(): Promise<Item[]> {
    const response = await this.page.waitForResponse(
      (r) => r.request().method() === "GET" && new URL(r.url()).pathname === "/api/items",
    );
    return (await response.json()) as Item[];
  }

  /** Fills the Add form and submits it; returns the POST response and the list the page reloads after it. */
  async add(name: string, qty: string): Promise<{ post: Response; listAfter: Item[] }> {
    await this.nameInput.fill(name);
    await this.quantityInput.fill(qty);
    let post: Response | undefined;
    // The page reloads the list after the POST answers: wait for the first GET after it.
    const reload = this.page.waitForResponse((r) => {
      const isItems = new URL(r.url()).pathname === "/api/items";
      if (isItems && r.request().method() === "POST") post = r;
      return isItems && r.request().method() === "GET" && post !== undefined;
    });
    await this.addButton.click();
    const listAfter = (await (await reload).json()) as Item[];
    return { post: post as Response, listAfter };
  }
}
