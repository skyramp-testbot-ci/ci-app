// Journey: add an item with a quantity to the shopping list, through the page only.
import { test, expect } from "@playwright/test";
import { checkRequestPayload } from "@skyramp/skyramp";
import { deleteItemsNamed, uniqueName } from "../support/items";
import { ShoppingListPage } from "../support/shopping-list-page";

const name = uniqueName("Milk");

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, [name]);
});

test("add an item with a quantity to the shopping list", async ({ page }) => {
  const list = new ShoppingListPage(page);
  let others = 0;

  await test.step("1. open the shopping list and note the total", async () => {
    await list.open();
    await expect.soft(list.row("Apple")).toHaveText(ShoppingListPage.rowText("Apple", 3));
    await expect.soft(list.total).toHaveText(/^Total items: \d+$/);
  });

  await test.step("2. type Milk as the name and 2 as the quantity", async () => {
    await list.fill(name, 2);
    await expect.soft(list.nameInput).toHaveValue(name);
    await expect.soft(list.qtyInput).toHaveValue("2");
    await expect.soft(list.row(name)).toHaveCount(0);
  });

  await test.step("3. click Add", async () => {
    const { post, listed } = await list.clickAdd();
    checkRequestPayload(post.request().postDataJSON(), { name, qty: 2 });
    others = listed.filter((item) => item.name !== name).reduce((sum, item) => sum + item.qty, 0);
    await expect.soft(list.row(name)).toHaveText(ShoppingListPage.rowText(name, 2));
    await expect.soft(list.total).toHaveText(`Total items: ${others + 2}`);
    await expect.soft(list.error).toHaveText("");
  });

  await test.step("after a reload, Milk × 2 is still listed", async () => {
    await list.open();
    await expect.soft(list.row(name)).toHaveText(ShoppingListPage.rowText(name, 2));
  });
});
