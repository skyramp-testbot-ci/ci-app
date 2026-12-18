// Page object for the shopping list page (/).
import { expect, type Locator, type Page } from "@playwright/test";
import { newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { appUrl } from "./items-api";

export class ShoppingListPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly items: Locator;
  readonly total: Locator;
  readonly error: Locator;
  readonly nameInput: Locator;
  readonly quantityInput: Locator;
  readonly addButton: Locator;

  constructor(page: Page) {
    // Wrap the Playwright page with Skyramp's page.
    this.page = newSkyrampPlaywrightPage(page);
    this.heading = this.page.getByRole("heading", { name: "Shopping list" });
    this.items = this.page.getByTestId("items");
    this.total = this.page.getByTestId("total");
    this.error = this.page.getByTestId("error");
    this.nameInput = this.page.getByRole("textbox", { name: "Name" });
    this.quantityInput = this.page.getByRole("spinbutton", { name: "Quantity" });
    this.addButton = this.page.getByRole("button", { name: "Add" });
  }

  /** Opens / and waits until the list has loaded (the seeded Apple row is shown). */
  async open(): Promise<void> {
    await this.page.goto(`${appUrl()}/`);
    await expect(this.items).toContainText("Apple × 3");
  }

  /** The list row for an item, found by its name. */
  row(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: name });
  }

  /** The number shown in "Total items: N". */
  async totalCount(): Promise<number> {
    const text = (await this.total.textContent()) ?? "";
    const match = text.match(/^Total items: (\d+)$/);
    if (!match) throw new Error(`total reads "${text}"`);
    return Number(match[1]);
  }

  /** Fills the form and clicks Add; returns the POST /api/items request body the page sent. */
  async add(name: string, quantity: number): Promise<unknown> {
    await this.nameInput.fill(name);
    await this.quantityInput.fill(String(quantity));
    const posted = this.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    await this.addButton.click();
    return (await posted).request().postDataJSON();
  }
}
