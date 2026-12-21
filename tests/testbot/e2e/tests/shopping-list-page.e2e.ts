// The shopping list page shows a newly added item with the quantity the user entered, and its total counts it.
import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, listItems, uniqueName } from "../support/items-api";
import { ShoppingListPage } from "../support/shopping-list-page";

test.describe("shopping list page", () => {
  let created: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, created);
    created = [];
  });

  test("adding Milk with quantity 2 lists it as Milk × 2 without a reload", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const list = new ShoppingListPage(page);
    const name = uniqueName("Milk");
    created.push(name);
    await list.open();

    const response = await list.add(name, "2");
    checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
    expect(response.status()).toBe(201);

    await expect(list.row(name)).toHaveCount(1);
    await expect(list.row(name)).toContainText(`${name} × 2`);
    await expect(list.error).toHaveText("");
  });

  test("the total rises by the quantity of the item added", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const list = new ShoppingListPage(page);
    const name = uniqueName("Milk");
    created.push(name);
    await list.open();
    const listBefore = await listItems(request);
    const before = await list.totalCount();

    const response = await list.add(name, "2");
    checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
    await expect(list.row(name)).toHaveCount(1);

    await list.expectTotalAdds(request, before, listBefore, name, 2);
  });

  test("after a reload the item still shows the quantity entered and the total still counts it", async ({ page, request }) => {
    page = newSkyrampPlaywrightPage(page);
    const list = new ShoppingListPage(page);
    const name = uniqueName("Milk");
    created.push(name);
    await list.open();
    const listBefore = await listItems(request);
    const before = await list.totalCount();

    const response = await list.add(name, "2");
    checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
    await expect(list.row(name)).toHaveCount(1);

    await list.reload();
    await expect(list.row(name)).toHaveCount(1);
    await expect(list.row(name)).toContainText(`${name} × 2`);
    await list.expectTotalAdds(request, before, listBefore, name, 2);
  });
});
