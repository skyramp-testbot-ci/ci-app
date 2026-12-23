import { checkRequestPayload } from "@skyramp/skyramp";
import { expect, test } from "../support/fixtures";

test("an added item's row shows the quantity entered, also after a reload", async ({ shoppingList, uniqueName }) => {
  const name = uniqueName("Tea");
  await shoppingList.open();

  const request = await shoppingList.add(name, 4);
  checkRequestPayload(request.postDataJSON(), { name, qty: 4 });

  // The row's text ends with its Remove button's.
  await expect(shoppingList.row(name)).toHaveCount(1);
  await expect.soft(shoppingList.row(name)).toHaveText(`${name} × 4Remove`);
  await expect.soft(shoppingList.error).toHaveText("");

  await shoppingList.reload();
  await expect(shoppingList.row(name)).toHaveCount(1);
  await expect.soft(shoppingList.row(name)).toHaveText(`${name} × 4Remove`);
});

test("the total rises by the quantity entered", async ({ shoppingList, uniqueName }) => {
  const name = uniqueName("Coffee");
  await shoppingList.open();

  const request = await shoppingList.add(name, 4);
  checkRequestPayload(request.postDataJSON(), { name, qty: 4 });
  await expect(shoppingList.row(name)).toHaveCount(1);

  await expect
    .poll(() => shoppingList.countedInTotal(name), { message: "the total less the other rows' quantities" })
    .toBe(4);
});
