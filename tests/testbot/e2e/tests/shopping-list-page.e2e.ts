import { expect, test } from "../support/shopping-list-page";

test("an item added on the page shows the quantity entered, also after a reload", async ({ shoppingList, itemName }) => {
  await shoppingList.open();
  await shoppingList.fillItem(itemName, 3);
  const response = await shoppingList.submit();
  expect(response.request().postDataJSON()).toEqual({ name: itemName, qty: 3 });

  // The entry's text ends with its Remove button's.
  await expect.soft(shoppingList.item(itemName)).toHaveText(`${itemName} × 3Remove`);
  await expect.soft(shoppingList.error).toHaveText("");

  await shoppingList.reload();
  await expect.soft(shoppingList.item(itemName)).toHaveText(`${itemName} × 3Remove`);
  await expect.soft(shoppingList.error).toHaveText("");
});

test("the total rises by the quantity entered", async ({ shoppingList, itemName }) => {
  await shoppingList.open();
  const before = await shoppingList.totalCount();
  await shoppingList.fillItem(itemName, 3);
  const response = await shoppingList.submit();
  expect(response.request().postDataJSON()).toEqual({ name: itemName, qty: 3 });

  await expect(shoppingList.item(itemName)).toBeVisible();
  await expect(shoppingList.total).toHaveText(`Total items: ${before + 3}`);
});
