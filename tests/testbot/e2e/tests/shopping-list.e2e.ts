// Journey: a shopper opens the list, adds Milk with quantity 2, and sees it listed with the total raised.
import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { ShoppingListPage, deleteItemsNamed, uniqueName } from "../support/shopping-list";

const made: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, made.splice(0));
});

test("add an item with a quantity to the shopping list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Milk");
  made.push(name);
  let totalBefore = 0;

  await test.step("1. open the shopping list and see the items and total", async () => {
    await list.open();
    await expect.soft(list.total).toHaveText(/^Total items: \d+$/);
    totalBefore = await list.totalCount();
  });

  await test.step("2. type the name and quantity", async () => {
    await list.nameInput.fill(name);
    await list.quantityInput.fill("2");
    await expect.soft(list.nameInput).toHaveValue(name);
    await expect.soft(list.quantityInput).toHaveValue("2");
    await expect.soft(list.line(name)).toHaveCount(0);
    await expect.soft(list.total).toHaveText(`Total items: ${totalBefore}`);
  });

  await test.step("3. click Add and see the item with its quantity and the total raised", async () => {
    const responsePromise = page.waitForResponse(
      (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
    );
    await list.addButton.click();
    const response = await responsePromise;
    checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
    await expect.soft(list.line(name)).toHaveCount(1);
    await expect.soft(list.line(name)).toContainText(`${name} × 2`);
    await expect.soft(list.items).toContainText("Apple × 3");
    await expect.soft(list.error).toHaveText("");
    await expect.soft(list.total).toHaveText(`Total items: ${totalBefore + 2}`);

    await page.reload();
    await expect.soft(list.line(name)).toContainText(`${name} × 2`);
    await expect.soft(list.total).toHaveText(`Total items: ${totalBefore + 2}`);
  });
});
