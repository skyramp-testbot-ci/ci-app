import { test as base, type Locator, type Page } from "@playwright/test";
import { expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { ItemsApi, requiredUrl, uniqueName } from "./items-api";

/** The shopping list page: the list, its total and the form that adds an item. */
export class ShoppingListPage {
  readonly heading: Locator;
  readonly items: Locator;
  readonly total: Locator;
  readonly error: Locator;
  readonly name: Locator;
  readonly quantity: Locator;
  readonly addButton: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { name: "Shopping list" });
    this.items = page.getByTestId("items").getByRole("listitem");
    this.total = page.getByTestId("total");
    this.error = page.getByTestId("error");
    this.name = page.getByRole("textbox", { name: "Name" });
    this.quantity = page.getByRole("spinbutton", { name: "Quantity" });
    this.addButton = page.getByRole("button", { name: "Add", exact: true });
  }

  /** The list entry that holds this name. */
  item(name: string) {
    return this.items.filter({ hasText: name });
  }

  /** Opens the page and waits for its items: the page draws the total together with them. */
  async open() {
    await this.page.goto(`${requiredUrl("SKYRAMP_TEST_SERVICE_URL_UI")}/`);
    await expect(this.items).not.toHaveCount(0);
  }

  async reload() {
    await this.page.reload();
    await expect(this.items).not.toHaveCount(0);
  }

  /** The number in "Total items: N". */
  async totalCount() {
    await expect(this.total).toHaveText(/^Total items: \d+$/);
    return Number((await this.total.innerText()).replace("Total items: ", ""));
  }

  async fillItem(name: string, quantity: number) {
    await this.name.fill(name);
    await this.quantity.fill(String(quantity));
  }

  /** Clicks Add and returns the answer to the request it sends. */
  async submit() {
    const answered = this.page.waitForResponse(
      (response) => new URL(response.url()).pathname === "/api/items" && response.request().method() === "POST",
    );
    await this.addButton.click();
    return answered;
  }
}

/** Gives a test the page and a name for the item it adds, and removes that item when the test ends. */
export const test = base.extend<{ shoppingList: ShoppingListPage; itemName: string }>({
  shoppingList: async ({ page }, use) => {
    await use(new ShoppingListPage(newSkyrampPlaywrightPage(page)));
  },
  itemName: async ({ request }, use) => {
    const name = uniqueName("page item");
    await use(name);
    await new ItemsApi(request).removeNamed(name);
  },
});

export { expect };
