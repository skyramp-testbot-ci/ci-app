import { newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { expect, test } from "./items-fixture";
import { rowText, ShoppingListPage } from "./shopping-list-page";

test("an added item's row shows the quantity entered, also after a reload", async ({ page, items }) => {
  const list = new ShoppingListPage(newSkyrampPlaywrightPage(page));
  const name = items.uniqueName("Bananas");
  await list.open();

  await list.fill(name, 4);
  await list.submit(name, 4);
  // Soft, so a wrong row now does not hide what a reload shows.
  await expect.soft(list.row(name)).toHaveText(rowText(name, 4));

  await list.reload();
  await expect.soft(list.row(name)).toHaveText(rowText(name, 4));

  await list.remove(name);
});

test("the total goes up by the quantity entered", async ({ page, items }) => {
  const list = new ShoppingListPage(newSkyrampPlaywrightPage(page));
  const name = items.uniqueName("Oranges");
  await list.open();
  const before = await list.readTotal();

  await list.fill(name, 4);
  await list.submit(name, 4);

  await expect(list.total).toHaveText(`Total items: ${before + 4}`);
});
