import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, uniqueName } from "../support/shopping-list";
import { ShoppingListPage } from "../support/shopping-list-page";

// Journey: a shopper opens the list, enters Milk with quantity 2 and adds it.

let name = "";

test.afterEach(async ({ request }) => {
  if (name) await deleteItemsNamed(request, [name]);
});

test("shopper adds Milk with quantity 2 to the shopping list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  name = uniqueName("Milk");

  await test.step("1. open the shopping list and read the total", async () => {
    await list.open();
    await expect.soft(list.row("Apple")).toHaveText(list.rowText("Apple", 3));
    await list.expectTotalIsOthersPlus([], 0, true);
  });

  await test.step("2. type Milk as the name and 2 as the quantity", async () => {
    await list.nameInput.fill(name);
    await list.quantityInput.fill("2");
    await expect.soft(list.nameInput).toHaveValue(name);
    await expect.soft(list.quantityInput).toHaveValue("2");
    await expect.soft(list.row(name)).toHaveCount(0);
    await list.expectTotalIsOthersPlus([name], 0, true);
  });

  await test.step("3. click Add", async () => {
    const responsePromise = page.waitForResponse(
      (response) => response.url().endsWith("/api/items") && response.request().method() === "POST",
    );
    await list.addButton.click();
    const response = await responsePromise;
    checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
    expect.soft(response.status()).toBe(201);
    await expect.soft(list.row(name)).toHaveText(list.rowText(name, 2));
    await list.expectTotalIsOthersPlus([name], 2, true);
    await expect.soft(list.error).toHaveText("");
  });

  await test.step("the added item is still there after a reload", async () => {
    await list.open();
    await expect.soft(list.row(name)).toHaveText(list.rowText(name, 2));
    await list.expectTotalIsOthersPlus([name], 2, true);
  });
});
