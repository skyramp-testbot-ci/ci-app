import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, uniqueName } from "../support/shopping-list";
import { ShoppingListPage } from "../support/shopping-list-page";

// Adding an item on the shopping list page shows it with the quantity entered and raises the total by that quantity.

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

for (const { base, qty } of [
  { base: "Milk", qty: 2 },
  { base: "Juice", qty: 4 },
]) {
  test(`adding ${base} with quantity ${qty} lists it as × ${qty} and raises the total by ${qty}`, async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const list = new ShoppingListPage(page);
    const name = uniqueName(base);
    created.push(name);

    await list.open();
    await expect(list.row(name)).toHaveCount(0);

    await list.nameInput.fill(name);
    await list.quantityInput.fill(String(qty));
    const responsePromise = page.waitForResponse(
      (response) => response.url().endsWith("/api/items") && response.request().method() === "POST",
    );
    await list.addButton.click();
    const response = await responsePromise;
    checkRequestPayload(response.request().postDataJSON(), { name, qty });
    expect(response.status()).toBe(201);

    await expect.soft(list.row(name)).toHaveText(list.rowText(name, qty));
    await list.expectTotalIsOthersPlus([name], qty, true);
    await expect(list.error).toHaveText("");
    await expect(list.nameInput).toHaveValue("");
    await expect(list.quantityInput).toHaveValue("1");
  });
}
