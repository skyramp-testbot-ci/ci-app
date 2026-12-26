import { expect, test } from "../support/items-fixtures";

// Each test first adds an item of quantity 1, so the page has a row to wait for even when the list was empty.

test("the row of an item added with quantity 3 shows that quantity", async ({ itemsApi, shoppingList, uniqueName }) => {
  const existing = uniqueName("Existing");
  expect((await itemsApi.add({ name: existing, qty: 1 })).status()).toBe(201);
  const name = uniqueName("Pears");
  await shoppingList.open();
  await expect(shoppingList.row(existing)).toBeVisible();

  const sent = await shoppingList.add(name, 3);

  expect(sent).toEqual({ name, qty: 3 });
  await expect(shoppingList.row(name)).toHaveCount(1);
  await expect(shoppingList.error).toHaveText("");
  await expect(shoppingList.row(name)).toHaveText(shoppingList.rowText(name, 3));
});

test("the total rises by 5 when an item with quantity 5 is added", async ({ itemsApi, shoppingList, uniqueName }) => {
  const existing = uniqueName("Existing");
  expect((await itemsApi.add({ name: existing, qty: 1 })).status()).toBe(201);
  const name = uniqueName("Plums");
  await shoppingList.open();
  await expect(shoppingList.row(existing)).toBeVisible();
  const before = await shoppingList.readTotal();

  const sent = await shoppingList.add(name, 5);

  expect(sent).toEqual({ name, qty: 5 });
  await expect(shoppingList.row(name)).toBeVisible();
  await expect(shoppingList.total).toHaveText(`Total items: ${before + 5}`);
});
