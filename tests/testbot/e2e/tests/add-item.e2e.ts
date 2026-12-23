import { expect, test } from "../support/shopping-list-page";

test("a user adds an item with a quantity and finds it, and the total, unchanged after a reload", async ({ shoppingList, itemName }) => {
  // Room for every step's checks to wait out their own timeouts, so a failed one does not stop the rest.
  test.setTimeout(60_000);
  let before = 0;

  await test.step("1. open the shopping list", async () => {
    await shoppingList.open();
    await expect(shoppingList.heading).toBeVisible();
    before = await shoppingList.totalCount();
  });

  await test.step("2. enter a name and quantity 3", async () => {
    await shoppingList.fillItem(itemName, 3);
    await expect(shoppingList.name).toHaveValue(itemName);
    await expect(shoppingList.quantity).toHaveValue("3");
  });

  await test.step("3. click Add", async () => {
    const response = await shoppingList.submit();
    expect.soft(response.request().postDataJSON()).toEqual({ name: itemName, qty: 3 });
    // The entry's text ends with its Remove button's.
    await expect.soft(shoppingList.item(itemName)).toHaveText(`${itemName} × 3Remove`);
    await expect.soft(shoppingList.total).toHaveText(`Total items: ${before + 3}`);
    await expect.soft(shoppingList.error).toHaveText("");
  });

  await test.step("4. reload the page", async () => {
    await shoppingList.reload();
    await expect.soft(shoppingList.item(itemName)).toHaveText(`${itemName} × 3Remove`);
    await expect.soft(shoppingList.total).toHaveText(`Total items: ${before + 3}`);
  });
});
