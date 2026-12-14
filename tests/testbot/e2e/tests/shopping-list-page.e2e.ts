// The shopping list page shows the quantity an item is added with, and the total counts it.
import { checkRequestPayload, expect, newSkyrampPlaywrightPage, test } from "@skyramp/skyramp";
import { deleteItemsNamed, pagesUrl, uniqueName } from "../support/items-api";
import { ShoppingListPage } from "../support/shopping-list-page";

let made: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, made);
  made = [];
});

test("adding an item with quantity 3 lists it with that quantity and raises the total by 3", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Eggs");
  made.push(name);

  await page.goto(`${pagesUrl()}/`);
  await expect(list.items).toContainText("Apple × 3");
  const before = await list.totalCount();

  await list.nameInput.fill(name);
  await list.qtyInput.fill("3");
  const responsePromise = page.waitForResponse(
    (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
  );
  await list.addButton.click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name, qty: 3 });

  await expect(list.entry(name)).toHaveText(`${name} × 3Remove`);
  await expect(list.entry(name).getByRole("button", { name: "Remove" })).toBeVisible();
  await expect(list.total).toHaveText(`Total items: ${before + 3}`);
  await expect(list.error).toHaveText("");
});
