import { expect } from "@skyramp/skyramp";
import { test } from "../support/shopping-list-items";
import { rowText, ShoppingListPage } from "../support/shopping-list-page";

// A failed check lets the next step run. Each follows a wait for the row, drawn together with the total, so it is short.
const check = expect.configure({ soft: true, timeout: 2_000 });

test("add several of an item to the shopping list", async ({ page, newItemName }) => {
  const name = newItemName("Oranges");
  const list = new ShoppingListPage(page);
  let before = 0;

  await test.step("open the shopping list", async () => {
    await list.open();
    await check(list.row("Apple")).toContainText(rowText("Apple", 3));
    await check(list.total).toBeVisible();
    before = await list.totalCount();
  });

  await test.step("add the item with a quantity of 2", async () => {
    await list.add(name, 2);
    await check(list.row(name)).toContainText(rowText(name, 2));
    await check(list.total).toHaveText(`Total items: ${before + 2}`);
    await check(list.error).toBeEmpty();
  });

  await test.step("reload the page", async () => {
    await list.page.reload();
    await list.row(name).waitFor();
    await check(list.row(name)).toContainText(rowText(name, 2));
    await check(list.total).toHaveText(`Total items: ${before + 2}`);
  });
});
