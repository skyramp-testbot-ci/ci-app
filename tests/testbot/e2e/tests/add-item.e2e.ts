import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, uniqueName, type Item } from "../support/items-api";
import { expectedTotal, ShoppingListPage } from "../support/shopping-list-page";

test.describe("shopping list journey", () => {
  const name = uniqueName("Milk");

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, [name]);
  });

  test("add an item with a quantity to the shopping list", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const list = new ShoppingListPage(page);
    let afterAdd: Item[] = [];

    await test.step("1. open the shopping list and read the total", async () => {
      const before = await list.open();
      await expect.soft(list.row("Apple")).toContainText("Apple × 3");
      await expect.soft(list.total).toHaveText(expectedTotal(before, name, 0));
    });

    await test.step("2. type the name and quantity 2, then click Add", async () => {
      await list.nameInput.fill(name);
      await list.qtyInput.fill("2");
      const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
      const reloaded = list.nextLoad();
      await list.addButton.click();
      const response = await posted;
      checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
      afterAdd = await reloaded;
      await expect(list.row(name)).toHaveCount(1);
      await expect.soft(list.row(name)).toContainText(`${name} × 2`);
      await expect.soft(list.error).toHaveText("");
      await expect.soft(list.nameInput).toHaveValue("");
    });

    await test.step("3. check the total, reload, and check the list and total again", async () => {
      await expect.soft(list.total).toHaveText(expectedTotal(afterAdd, name, 2));
      const afterReload = await list.open({ reload: true });
      await expect.soft(list.row(name)).toContainText(`${name} × 2`);
      await expect.soft(list.total).toHaveText(expectedTotal(afterReload, name, 2));
    });
  });
});
