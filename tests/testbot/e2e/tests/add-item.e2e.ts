import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, uniqueName } from "../support/items";
import { ShoppingListPage } from "../support/shopping-list-page";

// Journey: a user adds an item with a quantity to the shopping list.

test.use({ viewport: { width: 1280, height: 900 } });

test("add an item with a quantity to the shopping list", async ({ page }) => {
  page.setDefaultTimeout(15000);
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Milk");
  let before = 0;

  try {
    await test.step("1. open the shopping list and note the total", async () => {
      await list.open();
      await expect.soft(list.row("Apple")).toHaveCount(1);
      await expect.soft(list.total).toHaveText(/^Total items: \d+$/);
      before = await list.totalCount();
    });

    await test.step("2. type the name and a quantity of 2", async () => {
      await list.nameInput.fill(name);
      await list.quantityInput.fill("2");
      await expect.soft(list.nameInput).toHaveValue(name);
      await expect.soft(list.quantityInput).toHaveValue("2");
      await expect.soft(list.row(name)).toHaveCount(0);
    });

    await test.step("3. click Add", async () => {
      const responsePromise = page.waitForResponse(
        (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
      );
      await list.addButton.click();
      const response = await responsePromise;
      checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
      await expect.soft(list.row(name)).toHaveText(ShoppingListPage.rowText(name, 2));
      await expect.soft(list.total).toHaveText(`Total items: ${before + 2}`);
      await expect.soft(list.error).toHaveText("");
    });
  } finally {
    await deleteItemsNamed(page.request, name);
  }
});
