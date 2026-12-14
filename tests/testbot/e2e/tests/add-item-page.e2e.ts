// The shopping list page's Add form: the new line shows the quantity entered, and the total grows by it.
import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, expectedTotal, sumQty, uniqueName } from "../support/shopping-list-api";
import { ShoppingListPage } from "../support/shopping-list-page";

const made: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, made.splice(0));
});

test.describe("Add form on the shopping list page", () => {
  test("shows the new line with the quantity entered", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const list = new ShoppingListPage(page);
    const name = uniqueName("Milk");
    made.push(name);

    await list.open();
    const { post } = await list.add(name, "2");
    checkRequestPayload(post.request().postDataJSON(), { name, qty: 2 });

    await expect(list.line(name)).toHaveText(`${name} × 2Remove`);
    await expect(list.error).toHaveText("");
  });

  test("adds the quantity entered to the total", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const list = new ShoppingListPage(page);
    const name = uniqueName("Milk");
    made.push(name);

    const before = await list.open();
    await expect(list.total).toHaveText(`Total items: ${sumQty(before)}`);
    const { post, listAfter } = await list.add(name, "2");
    checkRequestPayload(post.request().postDataJSON(), { name, qty: 2 });

    await expect(list.total).toHaveText(`Total items: ${expectedTotal(before, listAfter, name, 2)}`);
  });
});
