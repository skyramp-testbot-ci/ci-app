import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { ShoppingListPage, deleteItemsNamed, qtyOfOthers, requiredUrl, uniqueName, type Item } from "../support/shopping-list";

const uiUrl = requiredUrl("SKYRAMP_TEST_SERVICE_URL_UI");
const apiUrl = requiredUrl("SKYRAMP_TEST_BASE_URL");

test("a shopper adds an item with a quantity and sees it counted, also after a reload", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Milk");
  try {
    await test.step("1. open the shopping list and note the total", async () => {
      const shown: Item[] = await list.open(uiUrl);
      // The page's total is the sum of every listed item's qty.
      await expect.soft(list.total).toHaveText(`Total items: ${qtyOfOthers(shown, name)}`);
      await expect.soft(list.items.getByRole("listitem")).toHaveCount(shown.length);
    });

    await test.step("2. type a name and Quantity 2, and click Add", async () => {
      const { post, listed } = await list.addItem(name, "2");
      checkRequestPayload(post.request().postDataJSON(), { name, qty: 2 });
      expect.soft(post.status()).toBe(201);
      await expect.soft(list.row(name)).toHaveText(`${name} × 2Remove`);
      await expect.soft(list.total).toHaveText(`Total items: ${qtyOfOthers(listed, name) + 2}`);
      await expect.soft(list.error).toHaveText("");
    });

    await test.step("3. reload the page", async () => {
      const reloaded = await list.reload();
      await expect.soft(list.row(name)).toHaveText(`${name} × 2Remove`);
      await expect.soft(list.total).toHaveText(`Total items: ${qtyOfOthers(reloaded, name) + 2}`);
    });
  } finally {
    await deleteItemsNamed(request, apiUrl, [name]);
  }
});
