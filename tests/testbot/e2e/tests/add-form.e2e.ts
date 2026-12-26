import { expect } from "@skyramp/skyramp";
import { test } from "../support/shopping-list-items";
import { rowText, ShoppingListPage } from "../support/shopping-list-page";

test.describe("add form", () => {
  test("the row of an added item shows the quantity entered", async ({ page, newItemName }) => {
    const name = newItemName("Bread");
    const list = new ShoppingListPage(page);
    await list.open();

    await list.add(name, 4);

    await expect(list.error).toBeEmpty();
    await expect(list.row(name)).toContainText(rowText(name, 4));
  });

  test("the total rises by the quantity entered", async ({ page, newItemName }) => {
    const name = newItemName("Juice");
    const list = new ShoppingListPage(page);
    await list.open();
    const before = await list.totalCount();

    await list.add(name, 5);

    await expect(list.total).toHaveText(`Total items: ${before + 5}`);
  });
});
