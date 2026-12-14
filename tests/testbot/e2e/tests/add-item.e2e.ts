// Journey: add an item with a quantity to the shopping list, through the page.
import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, expectedTotal, sumQty, uniqueName, type Item } from "../support/shopping-list-api";
import { ShoppingListPage } from "../support/shopping-list-page";

test("add an item with a quantity to the shopping list", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Milk");

  try {
    let before: Item[] = [];
    await test.step("1. open the shopping list and note the total", async () => {
      before = await list.open();
      await expect.soft(list.total).toHaveText(`Total items: ${sumQty(before)}`);
      await expect.soft(list.items.getByRole("listitem")).toHaveCount(before.length);
    });

    await test.step("2. add Milk with quantity 2", async () => {
      const { post, listAfter } = await list.add(name, "2");
      checkRequestPayload(post.request().postDataJSON(), { name, qty: 2 });
      expect.soft(post.status()).toBe(201);

      await expect.soft(list.line(name)).toHaveText(`${name} × 2Remove`);
      await expect.soft(list.total).toHaveText(`Total items: ${expectedTotal(before, listAfter, name, 2)}`);
      await expect.soft(list.error).toHaveText("");
    });

    await test.step("outcome: after a reload Milk is still listed with quantity 2", async () => {
      await list.open();
      await expect(list.line(name)).toHaveText(`${name} × 2Remove`);
    });
  } finally {
    await deleteItemsNamed(request, [name]);
  }
});
