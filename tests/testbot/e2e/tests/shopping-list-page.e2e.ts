import { checkRequestPayload, expect, newSkyrampPlaywrightPage, test } from "@skyramp/skyramp";
import { deleteItemsNamed, rowText, ShoppingListPage, uniqueName } from "../support/shopping-list";

const PREFIX = "testbot-list-page-";

test.beforeEach(({ page }) => page.setDefaultTimeout(10_000));

test.afterEach(({ request }) => deleteItemsNamed(request, PREFIX));

test("an item added with quantity 2 shows that quantity in its row", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName(PREFIX);

  await list.open();
  await list.name.fill(name);
  await list.quantity.fill("2");
  checkRequestPayload((await list.submit()) as object, { name, qty: 2 });

  await expect(list.row(name)).toHaveCount(1);
  await expect(list.row(name)).toHaveText(rowText(name, 2));
});

test("the total rises by the quantity added", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName(PREFIX);

  await list.open();
  const before = await list.readTotal();
  await list.name.fill(name);
  await list.quantity.fill("2");
  checkRequestPayload((await list.submit()) as object, { name, qty: 2 });

  await expect(list.row(name)).toHaveCount(1);
  await expect(list.total).toHaveText(`Total items: ${before + 2}`);
});
