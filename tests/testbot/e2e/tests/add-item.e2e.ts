import { expect } from "@skyramp/skyramp";
import { test } from "../support/shopping-list";
import { rowText, ShoppingListPage } from "../support/shopping-list-page";

test("a shopper adds several of an item to the shopping list", async ({ page, api }) => {
  const name = api.uniqueName("Testbot journey Oranges");
  const list = new ShoppingListPage(page);
  let totalBefore = 0;

  await test.step("open the shopping list", async () => {
    totalBefore = await list.open();
    await expect.soft(list.heading).toBeVisible();
  });

  await test.step("enter a name and the quantity 4", async () => {
    await list.name.fill(name);
    await list.quantity.fill("4");
    await expect.soft(list.name).toHaveValue(name);
    await expect.soft(list.quantity).toHaveValue("4");
  });

  await test.step("click Add", async () => {
    await list.submit({ name, qty: 4 });
    await expect.soft(list.row(name)).toHaveCount(1);
    await expect.soft(list.row(name)).toHaveText(rowText(name, 4));
    await expect.soft(list.total).toHaveText(`Total items: ${totalBefore + 4}`);
    await expect.soft(list.error).toHaveText("");
  });

  await test.step("reload the page", async () => {
    await list.page.reload();
    await expect.soft(list.row(name)).toHaveCount(1);
    await expect.soft(list.row(name)).toHaveText(rowText(name, 4));
    await expect.soft(list.total).toHaveText(`Total items: ${totalBefore + 4}`);
  });
});
