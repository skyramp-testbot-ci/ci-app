// Journey: add an item with a quantity to the shopping list, through the page.
import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { ShoppingListPage, deleteItemsNamed, uniqueName } from "../support/shopping-list";

const name = uniqueName("Milk");

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, name);
});

test("add an item with a quantity to the shopping list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  let before = 0;

  await test.step("1. open the shopping list and note the Total items count", async () => {
    await list.open();
    await expect.soft(list.total).toHaveText(/^Total items: \d+$/);
    await expect.soft(list.row("Apple × 3")).toHaveCount(1);
    before = await list.totalCount();
  });

  await test.step("2. type the name and Quantity 2", async () => {
    await list.name.fill(name);
    await list.quantity.fill("2");
    await expect.soft(list.name).toHaveValue(name);
    await expect.soft(list.quantity).toHaveValue("2");
  });

  await test.step("3. click Add", async () => {
    const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    const reloaded = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
    await list.add.click();
    const response = await posted;
    checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
    await reloaded;
    await expect.soft(list.row(name)).toHaveText(`${name} × 2Remove`);
    await expect.soft(list.total).toHaveText(`Total items: ${before + 2}`);
    await expect.soft(list.error).toHaveText("");
  });
});
