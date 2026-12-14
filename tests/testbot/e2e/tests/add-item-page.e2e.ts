// Adding an item on the page shows the quantity entered and adds it to Total items (R3).
import { test, expect } from "@playwright/test";
import { checkRequestPayload } from "@skyramp/skyramp";
import { deleteItemsNamed, uniqueName } from "../support/items";
import { ShoppingListPage } from "../support/shopping-list-page";

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

test("adding Milk with quantity 2 shows the row Milk × 2 without a reload", async ({ page }) => {
  const list = new ShoppingListPage(page);
  const name = uniqueName("Milk");
  created.push(name);
  await list.open();

  await list.fill(name, 2);
  const { post } = await list.clickAdd();
  checkRequestPayload(post.request().postDataJSON(), { name, qty: 2 });
  expect(post.status()).toBe(201);

  await expect(list.row(name)).toHaveText(ShoppingListPage.rowText(name, 2));
  await expect(list.error).toHaveText("");
});

test("Total items rises by the quantity entered", async ({ page }) => {
  const list = new ShoppingListPage(page);
  const name = uniqueName("Milk");
  created.push(name);
  await list.open();
  await list.totalNumber();

  await list.fill(name, 2);
  const { post, listed } = await list.clickAdd();
  checkRequestPayload(post.request().postDataJSON(), { name, qty: 2 });

  // Items other tests may have added in the meantime count too: the total is everything else listed, plus the 2 entered.
  const others = listed.filter((item) => item.name !== name).reduce((sum, item) => sum + item.qty, 0);
  await expect(list.total).toHaveText(`Total items: ${others + 2}`);
});
