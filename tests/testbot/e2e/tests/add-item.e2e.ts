import { test, expect, type Page } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, uniqueName, type Item } from "../support/shopping-list";

// Drafted from a Skyramp walk of the add-item form, then strengthened.

function pageUrl(): string {
  // Defaults to the port server.js listens on unless PORT is set (also the one docker-compose.yml publishes).
  const url = process.env.SKYRAMP_TEST_SERVICE_URL_UI || "http://localhost:3000";
  return url.replace(/\/$/, "");
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The shopping-list page at /. */
class ShoppingListPage {
  constructor(readonly page: Page) {}

  get total() { return this.page.getByTestId("total"); }
  get items() { return this.page.getByTestId("items"); }
  get error() { return this.page.getByTestId("error"); }
  get nameInput() { return this.page.getByRole("textbox", { name: "Name" }); }
  get quantityInput() { return this.page.getByRole("spinbutton", { name: "Quantity" }); }
  get addButton() { return this.page.getByRole("button", { name: "Add" }); }

  itemNamed(name: string) {
    return this.items.getByRole("listitem").filter({ hasText: name });
  }

  /** The list item reads "<name> × <qty>" followed by its Remove button. */
  itemText(name: string, qty: number): RegExp {
    return new RegExp(`^${escapeRegExp(name)} × ${qty}\\s*Remove$`);
  }

  /** Opens / and returns the total shown once the page has loaded its items. */
  async open(): Promise<number> {
    const loaded = this.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
    await this.page.goto(`${pageUrl()}/`);
    const items = (await (await loaded).json()) as Item[];
    const sum = items.reduce((acc, item) => acc + item.qty, 0);
    await expect(this.total).toHaveText(`Total items: ${sum}`);
    return sum;
  }

  /** Fills the form, clicks Add and checks the request it sends. */
  async add(name: string, qty: number) {
    await this.nameInput.fill(name);
    await this.quantityInput.fill(String(qty));
    const posted = this.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    await this.addButton.click();
    const response = await posted;
    checkRequestPayload(response.request().postDataJSON(), { name, qty });
    return response;
  }
}

test.describe("add-item form", () => {
  const created: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, created.splice(0));
  });

  test("adding Milk with quantity 2 lists Milk × 2 and adds 2 to the total", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const list = new ShoppingListPage(page);
    const name = uniqueName("Milk");
    created.push(name);

    const before = await list.open();
    await list.add(name, 2);

    await expect.soft(list.itemNamed(name)).toHaveText(list.itemText(name, 2));
    await expect(list.total).toHaveText(`Total items: ${before + 2}`);
  });

  test("user adds an item with a quantity to the shopping list", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const list = new ShoppingListPage(page);
    const name = uniqueName("Milk");
    created.push(name);
    let before = 0;

    await test.step("1. open the shopping list and note the total", async () => {
      before = await list.open();
      await expect.soft(list.items).toBeVisible();
    });

    await test.step("2. add Milk with quantity 2", async () => {
      await list.add(name, 2);
      await expect.soft(list.itemNamed(name)).toHaveText(list.itemText(name, 2));
      await expect.soft(list.total).toHaveText(`Total items: ${before + 2}`);
      await expect.soft(list.error).toHaveText("");
    });

    await test.step("3. reload: Milk × 2 and the total are still there", async () => {
      await page.reload();
      await expect.soft(list.itemNamed(name)).toHaveText(list.itemText(name, 2));
      await expect.soft(list.total).toHaveText(`Total items: ${before + 2}`);
    });
  });
});
