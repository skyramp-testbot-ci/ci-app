// Page object for the shopping list page ("/").
import { expect, type Locator, type Page, type Response } from "@playwright/test";
import { newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { type Item, uiBaseUrl } from "./items";

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export class ShoppingListPage {
  readonly page: Page;
  readonly items: Locator;
  readonly total: Locator;
  readonly error: Locator;
  readonly nameInput: Locator;
  readonly qtyInput: Locator;
  readonly addButton: Locator;

  constructor(page: Page) {
    this.page = newSkyrampPlaywrightPage(page);
    this.items = this.page.getByTestId("items");
    this.total = this.page.getByTestId("total");
    this.error = this.page.getByTestId("error");
    this.nameInput = this.page.getByRole("textbox", { name: "Name" });
    this.qtyInput = this.page.getByRole("spinbutton", { name: "Quantity" });
    this.addButton = this.page.getByRole("button", { name: "Add" });
  }

  /** Opens the page and waits for the list it loads. */
  async open(): Promise<void> {
    const loaded = this.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
    await this.page.goto(`${uiBaseUrl()}/`);
    const listed = (await (await loaded).json()) as Item[];
    // The page has rendered the list it fetched once it shows one row per item in that response.
    await expect(this.items.getByRole("listitem")).toHaveCount(listed.length);
  }

  /** The list row for the item named `name`. */
  row(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: name });
  }

  /** Matches a row's whole text: "<name> × <qty>" followed by its Remove button. */
  static rowText(name: string, qty: number): RegExp {
    return new RegExp(`^${escapeRegExp(name)} × ${qty}\\s*Remove$`);
  }

  /** The number "Total items: N" shows. */
  async totalNumber(): Promise<number> {
    await expect(this.total).toHaveText(/^Total items: \d+$/);
    return Number((await this.total.textContent())!.replace(/\D/g, ""));
  }

  async fill(name: string, qty: number): Promise<void> {
    await this.nameInput.fill(name);
    await this.qtyInput.fill(String(qty));
  }

  /**
   * Clicks Add; resolves with the POST it sends and the list the page loads after it, so a test can work out what
   * the total must be even while other tests add items of their own.
   */
  async clickAdd(): Promise<{ post: Response; listed: Item[] }> {
    const post = this.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    const reload = this.page.waitForResponse(
      (r) => r.url().endsWith("/api/items") && r.request().method() === "GET",
    );
    await this.addButton.click();
    const posted = await post;
    const listed = (await (await reload).json()) as Item[];
    return { post: posted, listed };
  }
}
