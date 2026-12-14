// User journey: add an item with a quantity to the shopping list, and see it kept after a reload.
import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { ShoppingListPage, deleteItems, listItems, uniqueName } from "../support/shopping-list";

const name = uniqueName("Milk");

test.afterEach(async ({ request }) => {
  const mine = (await listItems(request)).filter((i) => i.name === name);
  await deleteItems(request, mine.map((i) => i.id));
});

test("adds an item with quantity 2 and keeps it, with the total, after a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  let before = 0;

  await test.step("1. open the list and note the total", async () => {
    await list.open();
    await expect(list.total).toHaveText(/^Total items: \d+$/);
    before = await list.totalValue();
    await expect(list.row(name)).toHaveCount(0);
  });

  await test.step("2. type the name and quantity", async () => {
    await list.nameInput.fill(name);
    await list.quantityInput.fill("2");
    await expect.soft(list.nameInput).toHaveValue(name);
    await expect.soft(list.quantityInput).toHaveValue("2");
    await expect.soft(list.row(name)).toHaveCount(0);
    await expect.soft(list.total).toHaveText(`Total items: ${before}`);
  });

  await test.step("3. click Add", async () => {
    const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    const reloaded = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
    await list.addButton.click();
    const response = await posted;
    checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
    await reloaded;
    await expect(list.row(name)).toHaveCount(1);
    await expect.soft(list.row(name)).toContainText(`${name} × 2`);
    // Rows other tests changed meanwhile are counted from what the page shows; this item adds 2.
    await expect.soft(list.total).toHaveText(`Total items: ${(await list.otherRowsQty(name)) + 2}`);
    await expect.soft(list.error).toHaveText("");
  });

  await test.step("4. reload the page", async () => {
    await page.reload();
    await expect(list.row(name)).toHaveCount(1);
    await expect.soft(list.row(name)).toContainText(`${name} × 2`);
    await expect.soft(list.total).toHaveText(`Total items: ${(await list.otherRowsQty(name)) + 2}`);
  });
});
