import { expect, listItems, rowText, sumOfQuantities, test } from "../support/shopping-list";

test.use({ itemPrefix: "Milk shopping-list" });

test("the new row shows the quantity entered, also after a reload", async ({ shoppingList, itemName }) => {
  await shoppingList.open();
  await shoppingList.name.fill(itemName);
  await shoppingList.quantity.fill("2");
  const response = await shoppingList.submit();
  expect(response.request().postDataJSON()).toEqual({ name: itemName, qty: 2 });

  const row = shoppingList.row(itemName);
  await expect(row).toHaveCount(1);
  await expect.soft(row, "the row after the add").toHaveText(rowText(itemName, 2));

  await shoppingList.reload();
  await expect(row).toHaveCount(1);
  await expect(row, "the row after a reload").toHaveText(rowText(itemName, 2));
});

test("the total rises by the quantity entered", async ({ request, shoppingList, itemName }) => {
  const totalBefore = sumOfQuantities(await listItems(request));
  await shoppingList.open();
  await expect(shoppingList.total).toHaveText(`Total items: ${totalBefore}`);

  await shoppingList.name.fill(itemName);
  await shoppingList.quantity.fill("2");
  const response = await shoppingList.submit();
  expect(response.request().postDataJSON()).toEqual({ name: itemName, qty: 2 });

  await expect(shoppingList.total).toHaveText(`Total items: ${totalBefore + 2}`);
});
