import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { ShoppingListPage, deleteItemsNamed, expectedTotal, uniqueName } from "../support/shopping-list";

// Drafted from the Skyramp walk of the add form (Name, Quantity 2, Add), then checked against what the page shows.
test.describe("shopping list page: adding an item with a quantity", () => {
  const made: string[] = [];

  test.afterEach(async ({ request }) => {
    for (const name of made.splice(0)) await deleteItemsNamed(request, name);
  });

  test("adding Milk with quantity 2 lists Milk × 2 and raises the total by 2", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const list = new ShoppingListPage(page);
    const name = uniqueName("Milk");
    made.push(name);

    await list.open();
    await expect(list.total).toHaveText(/^Total items: \d+$/);

    const { post, listed } = await list.add(name, "2");
    checkRequestPayload(post.request().postDataJSON(), { name, qty: 2 });
    expect(post.status()).toBe(201);

    await expect.soft(list.entry(name)).toHaveText(`${name} × 2Remove`);
    await expect.soft(list.total).toHaveText(expectedTotal(listed, name, 2));
    await expect.soft(list.error).toHaveText("");
    await expect(list.nameInput).toHaveValue("");
    await expect(list.quantityInput).toHaveValue("1");
  });

  test("Milk added with quantity 2 still shows × 2 and counts 2 in the total after a reload", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const list = new ShoppingListPage(page);
    const name = uniqueName("Milk");
    made.push(name);

    await list.open();
    const { post, listed } = await list.add(name, "2");
    checkRequestPayload(post.request().postDataJSON(), { name, qty: 2 });
    await expect.soft(list.entry(name)).toHaveText(`${name} × 2Remove`);
    await expect.soft(list.total).toHaveText(expectedTotal(listed, name, 2));
    await expect.soft(list.error).toHaveText("");

    const reloaded = await list.reload();
    await expect.soft(list.entry(name)).toHaveText(`${name} × 2Remove`);
    await expect(list.total).toHaveText(expectedTotal(reloaded, name, 2));
  });
});
