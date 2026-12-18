// Journey: a shopper adds an item with a quantity to the shopping list.
import { test, expect } from "@playwright/test";
import { checkRequestPayload } from "@skyramp/skyramp";
import { deleteItemsNamed, uniqueName } from "../support/items-api";
import { ShoppingListPage } from "../support/shopping-list-page";

const milk = uniqueName("Milk");

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, [milk]);
});

test("add an item with a quantity to the shopping list", async ({ page }) => {
  const list = new ShoppingListPage(page);
  let before = 0;

  await test.step("1. open the shopping list and note the total", async () => {
    await list.open();
    await expect(list.heading).toBeVisible();
    await expect(list.total).toHaveText(/^Total items: \d+$/);
    before = await list.totalCount();
  });

  await test.step("2. add Milk with quantity 2", async () => {
    const posted = await list.add(milk, 2);
    checkRequestPayload(posted, { name: milk, qty: 2 });
    await expect.soft(list.row(milk)).toHaveText(`${milk} × 2Remove`);
    await expect.soft(list.error).toHaveText("");
    await expect.soft(list.total).toHaveText(`Total items: ${before + 2}`);
  });

  await test.step("3. reload and see the item and total kept", async () => {
    await list.page.reload();
    await expect(list.items).toContainText("Apple × 3");
    await expect.soft(list.row(milk)).toHaveText(`${milk} × 2Remove`);
    await expect.soft(list.total).toHaveText(`Total items: ${before + 2}`);
  });
});
