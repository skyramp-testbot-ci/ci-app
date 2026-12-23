import { expect } from "@skyramp/skyramp";
import { test } from "../support/shopping-list";
import { rowText, ShoppingListPage } from "../support/shopping-list-page";

test("an item added on the page shows the quantity entered and raises the total by it", async ({ page, api }) => {
  const name = api.uniqueName("Testbot page Tomatoes");
  const list = new ShoppingListPage(page);
  const totalBefore = await list.open();

  await list.name.fill(name);
  await list.quantity.fill("4");
  await list.submit({ name, qty: 4 });

  await expect(list.row(name)).toHaveCount(1);
  await expect.soft(list.row(name)).toHaveText(rowText(name, 4));
  await expect.soft(list.total).toHaveText(`Total items: ${totalBefore + 4}`);

  await list.page.reload();
  await expect(list.row(name)).toHaveCount(1);
  await expect.soft(list.row(name)).toHaveText(rowText(name, 4));
  await expect.soft(list.total).toHaveText(`Total items: ${totalBefore + 4}`);
});
