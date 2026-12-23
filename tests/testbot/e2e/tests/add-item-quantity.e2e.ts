import { newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { expect, test } from "./items-fixture";
import { rowText, ShoppingListPage } from "./shopping-list-page";

// Checks are soft where the page still allows the next step, so one defect does not hide the rest.
test("a shopper adds an item with a quantity and finds it still there after a reload", async ({ page, items }) => {
  const list = new ShoppingListPage(newSkyrampPlaywrightPage(page));
  const name = items.uniqueName("Pears");
  let before = 0;

  await test.step("open the shopping list", async () => {
    await list.open();
    before = await list.readTotal();
  });

  await test.step("enter a name and the quantity 4", async () => {
    await list.fill(name, 4);
    await expect.soft(list.name).toHaveValue(name);
    await expect.soft(list.quantity).toHaveValue("4");
  });

  await test.step("click Add", async () => {
    await list.submit(name, 4);
    await expect.soft(list.row(name)).toHaveText(rowText(name, 4));
    await expect.soft(list.total).toHaveText(`Total items: ${before + 4}`);
    await expect.soft(list.error).toHaveText("");
  });

  await test.step("reload the page", async () => {
    await list.reload();
    await expect.soft(list.row(name)).toHaveText(rowText(name, 4));
    await expect.soft(list.total).toHaveText(`Total items: ${before + 4}`);
  });

  await test.step("remove the item", async () => {
    await list.remove(name);
  });
});
