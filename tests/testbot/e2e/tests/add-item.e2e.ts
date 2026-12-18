import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { ShoppingListPage, deleteItemsNamed, expectedTotal, uniqueName } from "../support/shopping-list";

// Journey: add an item with a quantity to the shopping list, then reload it.
test("user adds Milk with quantity 2 and it stays on the list with its quantity after a reload", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Milk");

  try {
    await test.step("1. open the shopping list and note the total", async () => {
      await list.open();
      await expect.soft(list.heading).toBeVisible();
      await expect.soft(list.total).toHaveText(/^Total items: \d+$/);
    });

    await test.step("2. add Milk with quantity 2", async () => {
      const { post, listed } = await list.add(name, "2");
      checkRequestPayload(post.request().postDataJSON(), { name, qty: 2 });
      await expect.soft(list.entry(name)).toHaveText(`${name} × 2Remove`);
      await expect.soft(list.total).toHaveText(expectedTotal(listed, name, 2));
      await expect.soft(list.error).toHaveText("");
    });

    await test.step("3. reload the page", async () => {
      const reloaded = await list.reload();
      await expect.soft(list.entry(name)).toHaveText(`${name} × 2Remove`);
      await expect.soft(list.total).toHaveText(expectedTotal(reloaded, name, 2));
    });
  } finally {
    await deleteItemsNamed(request, name);
  }
});
