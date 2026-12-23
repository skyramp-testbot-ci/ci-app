import { checkRequestPayload } from "@skyramp/skyramp";
import { expect, test } from "../support/fixtures";
import { rowText } from "../support/shopping-list-page";

test("add several of an item to the shopping list", async ({ shoppingList, uniqueName }) => {
  const name = uniqueName("Bananas");
  let before = 0;

  await test.step("open the shopping list and read the total", async () => {
    await shoppingList.open();
    await expect(shoppingList.heading).toBeVisible();
    before = await shoppingList.readTotal();
    const quantities = await shoppingList.rowQuantities();
    expect.soft(before, "total against the sum of the rows").toBe(quantities.reduce((sum, qty) => sum + qty, 0));
  });

  await test.step("enter a name and a quantity of 4, and click Add", async () => {
    const request = await shoppingList.addItem(name, 4);
    checkRequestPayload(request.postDataJSON(), { name, qty: 4 });
    await expect(shoppingList.row(name)).toHaveCount(1);
    await expect.soft(shoppingList.row(name), "row after Add").toHaveText(rowText(name, 4));
    await expect.soft(shoppingList.total, "total after Add").toHaveText(`Total items: ${before + 4}`);
    await expect.soft(shoppingList.error).toBeEmpty();
  });

  await test.step("reload the page", async () => {
    await shoppingList.reload();
    await expect(shoppingList.row(name)).toHaveCount(1);
    await expect.soft(shoppingList.row(name), "row after the reload").toHaveText(rowText(name, 4));
    await expect.soft(shoppingList.total, "total after the reload").toHaveText(`Total items: ${before + 4}`);
  });

  await test.step("remove the item", async () => {
    await shoppingList.row(name).getByRole("button", { name: "Remove" }).click();
    await expect(shoppingList.row(name)).toHaveCount(0);
  });
});
