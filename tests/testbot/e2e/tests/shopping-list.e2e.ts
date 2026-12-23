import { checkRequestPayload } from "@skyramp/skyramp";
import { expect, test } from "../support/fixtures";
import { rowText } from "../support/shopping-list-page";

test("a row shows the quantity entered in the form, also after a reload", async ({ shoppingList, uniqueName }) => {
  const name = uniqueName("Pears");
  await shoppingList.open();

  const request = await shoppingList.addItem(name, 4);
  checkRequestPayload(request.postDataJSON(), { name, qty: 4 });
  await expect(shoppingList.row(name)).toHaveCount(1);
  await expect.soft(shoppingList.row(name), "row after Add").toHaveText(rowText(name, 4));

  await shoppingList.reload();
  await expect(shoppingList.row(name)).toHaveCount(1);
  await expect.soft(shoppingList.row(name), "row after the reload").toHaveText(rowText(name, 4));

  await shoppingList.row(name).getByRole("button", { name: "Remove" }).click();
  await expect(shoppingList.row(name)).toHaveCount(0);
});

test("adding an item raises the total by the quantity entered", async ({ shoppingList, uniqueName }) => {
  const name = uniqueName("Plums");
  await shoppingList.open();
  const before = await shoppingList.readTotal();

  const request = await shoppingList.addItem(name, 4);
  checkRequestPayload(request.postDataJSON(), { name, qty: 4 });
  await expect(shoppingList.row(name)).toHaveCount(1);
  await expect(shoppingList.total).toHaveText(`Total items: ${before + 4}`);
});
