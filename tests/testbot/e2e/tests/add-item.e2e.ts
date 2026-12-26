import { expect, test, type Item } from "../support/items-fixtures";

test("a shopper adds two of an item and still sees both counted after a reload", async ({
  itemsApi,
  shoppingList,
  uniqueName,
}) => {
  const existing = uniqueName("Existing");
  expect((await itemsApi.add({ name: existing, qty: 1 })).status()).toBe(201);
  const items: Item[] = await (await itemsApi.list()).json();
  const before = items.reduce((sum, item) => sum + item.qty, 0);
  const name = uniqueName("Lemons");

  await test.step("1. open the shopping list and see the items and their total", async () => {
    await shoppingList.open();
    await expect.soft(shoppingList.heading).toBeVisible();
    await expect.soft(shoppingList.row(existing)).toHaveText(shoppingList.rowText(existing, 1));
    await expect.soft(shoppingList.total).toHaveText(`Total items: ${before}`);
  });

  await test.step("2. add the item with quantity 2 and see its row and the new total", async () => {
    expect.soft(await shoppingList.add(name, 2)).toEqual({ name, qty: 2 });
    await expect.soft(shoppingList.row(name)).toHaveText(shoppingList.rowText(name, 2));
    await expect.soft(shoppingList.total).toHaveText(`Total items: ${before + 2}`);
  });

  await test.step("3. reload and see the same row and total", async () => {
    await shoppingList.reload();
    await expect.soft(shoppingList.row(name)).toHaveText(shoppingList.rowText(name, 2));
    await expect.soft(shoppingList.total).toHaveText(`Total items: ${before + 2}`);
  });
});
