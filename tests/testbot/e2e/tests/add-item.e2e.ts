import { checkRequestPayload } from "@skyramp/skyramp";
import { expect, test } from "../support/fixtures";

// Later steps still run after a failed check; the shorter wait keeps several failures within the test's time limit.
const softly = expect.configure({ soft: true, timeout: 3000 });

test("add an item with a quantity to the shopping list", async ({ shoppingList, itemsApi, uniqueName }) => {
  const alreadyListed = uniqueName("Sugar");
  const name = uniqueName("Tea");
  expect((await itemsApi.add({ name: alreadyListed, qty: 1 })).status()).toBe(201);

  await test.step("1. open the shopping list", async () => {
    await shoppingList.open();
    await softly(shoppingList.heading).toBeVisible();
    await softly(shoppingList.row(alreadyListed)).toBeVisible();
    await softly(shoppingList.total).toBeVisible();
    await softly(shoppingList.name).toBeVisible();
    await softly(shoppingList.quantity).toBeVisible();
    await softly(shoppingList.addButton).toBeVisible();
  });

  await test.step("2. add an item with a quantity of 4", async () => {
    const request = await shoppingList.add(name, 4);
    checkRequestPayload(request.postDataJSON(), { name, qty: 4 });
    await softly(shoppingList.row(name)).toHaveCount(1);
    await softly(shoppingList.row(name)).toHaveText(`${name} × 4Remove`);
    await softly(shoppingList.error).toHaveText("");
  });

  await test.step("3. the total counts all 4", async () => {
    await softly.poll(() => shoppingList.countedInTotal(name), { message: "the total less the other rows" }).toBe(4);
  });

  await test.step("4. reload: the row and the total still say 4", async () => {
    await shoppingList.reload();
    await softly(shoppingList.row(name)).toHaveCount(1);
    await softly(shoppingList.row(name)).toHaveText(`${name} × 4Remove`);
    await softly.poll(() => shoppingList.countedInTotal(name), { message: "the total less the other rows" }).toBe(4);
  });
});
