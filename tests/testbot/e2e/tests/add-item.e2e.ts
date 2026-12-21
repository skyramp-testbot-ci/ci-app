// User journey: add an item with a quantity to the shopping list, and see it counted, also after a reload.
import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, listItems, uniqueName, type Item } from "../support/items-api";
import { ShoppingListPage } from "../support/shopping-list-page";

test("user adds Milk with quantity 2 and the list and total count both units, also after a reload", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Milk");
  let before = 0;
  let listBefore: Item[] = [];

  try {
    await test.step("1. open the shopping list and note the total", async () => {
      await list.open();
      await expect(list.total).toHaveText(/^Total items: \d+$/);
      before = await list.totalCount();
      listBefore = await listItems(request);
    });

    await test.step("2. type Milk and quantity 2, then click Add", async () => {
      const response = await list.add(name, "2");
      checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
      await expect(list.row(name)).toHaveCount(1);
      await expect.soft(list.row(name)).toContainText(`${name} × 2`);
      await expect.soft(list.error).toHaveText("");
      await expect.soft(async () => list.expectTotalAdds(request, before, listBefore, name, 2)).toPass({ timeout: 6000 });
    });

    await test.step("3. reload the page", async () => {
      await list.reload();
      await expect(list.row(name)).toHaveCount(1);
      await expect.soft(list.row(name)).toContainText(`${name} × 2`);
      await expect.soft(async () => list.expectTotalAdds(request, before, listBefore, name, 2)).toPass({ timeout: 6000 });
    });
  } finally {
    await deleteItemsNamed(request, [name]);
  }
});
