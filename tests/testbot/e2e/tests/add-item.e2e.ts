import { expect, listItems, rowText, sumOfQuantities, test } from "../support/shopping-list";

test.use({ itemPrefix: "Milk add-item" });

test("a user adds an item with a quantity to the shopping list", async ({ request, shoppingList, itemName }) => {
  const totalBefore = sumOfQuantities(await listItems(request));
  const row = shoppingList.row(itemName);

  await test.step("open the shopping list", async () => {
    await shoppingList.open();
    await expect.soft(shoppingList.heading).toBeVisible();
    await expect.soft(shoppingList.total).toHaveText(`Total items: ${totalBefore}`);
  });

  await test.step("enter a name and the quantity 2", async () => {
    await shoppingList.name.fill(itemName);
    await shoppingList.quantity.fill("2");
    await expect.soft(shoppingList.name).toHaveValue(itemName);
    await expect.soft(shoppingList.quantity).toHaveValue("2");
  });

  await test.step("click Add", async () => {
    const response = await shoppingList.submit();
    expect.soft(response.request().postDataJSON()).toEqual({ name: itemName, qty: 2 });
    await expect.soft(row).toHaveCount(1);
    await expect.soft(row).toHaveText(rowText(itemName, 2));
    await expect.soft(shoppingList.total).toHaveText(`Total items: ${totalBefore + 2}`);
    await expect.soft(shoppingList.error).toBeEmpty();
  });

  await test.step("reload the page", async () => {
    await shoppingList.reload();
    await expect.soft(row).toHaveCount(1);
    await expect.soft(row).toHaveText(rowText(itemName, 2));
    await expect.soft(shoppingList.total).toHaveText(`Total items: ${totalBefore + 2}`);
  });
});
