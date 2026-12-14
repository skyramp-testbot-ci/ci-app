// Journey: add an item with a quantity to the shopping list.
import { checkRequestPayload, expect, newSkyrampPlaywrightPage, test } from "@skyramp/skyramp";
import { deleteItemsNamed, pagesUrl, uniqueName } from "../support/items-api";
import { ShoppingListPage } from "../support/shopping-list-page";

let made: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, made);
  made = [];
});

test("add an item with a quantity to the shopping list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Eggs");
  made.push(name);
  let before = 0;

  await test.step("open the shopping list and read the total", async () => {
    await page.goto(`${pagesUrl()}/`);
    await expect(list.items).toContainText("Apple × 3");
    await expect(list.total).toHaveText(/^Total items: \d+$/);
    before = await list.totalCount();
  });

  await test.step("add Eggs with quantity 3", async () => {
    await list.nameInput.fill(name);
    await list.qtyInput.fill("3");
    const responsePromise = page.waitForResponse(
      (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
    );
    await list.addButton.click();
    const response = await responsePromise;
    checkRequestPayload(response.request().postDataJSON(), { name, qty: 3 });

    await expect.soft(list.entry(name)).toHaveText(`${name} × 3Remove`);
    await expect.soft(list.total).toHaveText(`Total items: ${before + 3}`);
    await expect.soft(list.error).toHaveText("");
    await expect.soft(list.nameInput).toHaveValue("");
    await expect.soft(list.qtyInput).toHaveValue("1");
  });

  await test.step("after a reload, Eggs is still listed with quantity 3", async () => {
    await page.reload();
    await expect(list.items).toContainText("Apple × 3");
    await expect.soft(list.entry(name)).toHaveText(`${name} × 3Remove`);
    await expect.soft(list.total).toHaveText(`Total items: ${before + 3}`);
  });
});
