// The Add form shows each new item as "name × qty" and adds its qty to the total, from what the server stored.
import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { ShoppingListPage, deleteItemsNamed, uniqueName } from "../support/shopping-list";

test.describe("Add form", () => {
  let name = "";

  test.beforeEach(() => {
    name = uniqueName("Milk");
  });

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, name);
  });

  async function addThroughForm(list: ShoppingListPage, qty: string): Promise<void> {
    await list.name.fill(name);
    await list.quantity.fill(qty);
    const posted = list.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    const reloaded = list.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
    await list.add.click();
    const response = await posted;
    checkRequestPayload(response.request().postDataJSON(), { name, qty: Number(qty) });
    expect(response.status()).toBe(201);
    await reloaded;
  }

  test("an item added with Quantity 2 is listed as name × 2 without a reload", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const list = new ShoppingListPage(page);
    await list.open();
    await expect(list.row("Apple × 3")).toHaveCount(1);

    await addThroughForm(list, "2");

    await expect.soft(list.row(name)).toHaveText(`${name} × 2Remove`);
    await expect.soft(list.error).toHaveText("");
    await expect.soft(list.name).toHaveValue("");
    await expect.soft(list.quantity).toHaveValue("1");
  });

  test("Total items rises by the quantity added", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const list = new ShoppingListPage(page);
    await list.open();
    await expect(list.total).toHaveText(/^Total items: \d+$/);
    const before = await list.totalCount();

    await addThroughForm(list, "2");

    await expect(list.row(name)).toHaveCount(1);
    await expect(list.total).toHaveText(`Total items: ${before + 2}`);
  });
});
