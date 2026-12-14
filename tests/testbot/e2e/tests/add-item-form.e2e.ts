import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, uniqueName } from "../support/items-api";
import { expectedTotal, ShoppingListPage } from "../support/shopping-list-page";

test.describe("add-item form", () => {
  const name = uniqueName("Milk");

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, [name]);
  });

  test("an item added with quantity 2 is listed as × 2 and the total rises by 2", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const list = new ShoppingListPage(page);
    const before = await list.open();
    // On a fresh app (Apple × 3 only) this is "Total items: 3".
    await expect(list.total).toHaveText(expectedTotal(before, name, 0));

    await list.nameInput.fill(name);
    await list.qtyInput.fill("2");
    const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    const reloaded = list.nextLoad();
    await list.addButton.click();
    const response = await posted;
    checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
    const after = await reloaded;

    await expect(list.row(name)).toHaveCount(1);
    await expect.soft(list.row(name)).toContainText(`${name} × 2`);
    // On a fresh app this is "Total items: 5": the 3 before, plus 2.
    await expect.soft(list.total).toHaveText(expectedTotal(after, name, 2));
    await expect.soft(list.error).toHaveText("");
    await expect.soft(list.nameInput).toHaveValue("");
    await expect.soft(list.qtyInput).toHaveValue("1");

    const afterReload = await list.open({ reload: true });
    await expect.soft(list.row(name)).toContainText(`${name} × 2`);
    await expect.soft(list.total).toHaveText(expectedTotal(afterReload, name, 2));
  });
});
