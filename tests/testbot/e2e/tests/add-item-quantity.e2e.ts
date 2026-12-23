import { checkRequestPayload, expect, newSkyrampPlaywrightPage, test } from "@skyramp/skyramp";
import { deleteItemsNamed, rowText, ShoppingListPage, uniqueName } from "../support/shopping-list";

const PREFIX = "testbot-add-journey-";

test.beforeEach(({ page }) => page.setDefaultTimeout(10_000));

test.afterEach(({ request }) => deleteItemsNamed(request, PREFIX));

test("add an item with a quantity to the shopping list", async ({ page }) => {
  test.setTimeout(60_000); // each check that fails waits out its own timeout, and the rest still run
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName(PREFIX);
  let before = 0;

  await test.step("open the shopping list", async () => {
    await list.open();
    before = await list.readTotal();
  });

  await test.step("enter a name and the quantity 2", async () => {
    await list.name.fill(name);
    await list.quantity.fill("2");
    await expect.soft(list.name).toHaveValue(name);
    await expect.soft(list.quantity).toHaveValue("2");
  });

  await test.step("add the item", async () => {
    checkRequestPayload((await list.submit()) as object, { name, qty: 2 });
    await expect(list.row(name)).toHaveCount(1);
    await expect.soft(list.row(name)).toHaveText(rowText(name, 2));
    await expect.soft(list.total).toHaveText(`Total items: ${before + 2}`);
    await expect.soft(list.error).toHaveText("");
  });

  await test.step("reload the page", async () => {
    await page.reload();
    await expect(list.row(name)).toHaveCount(1);
    await expect.soft(list.row(name)).toHaveText(rowText(name, 2));
    await expect.soft(list.total).toHaveText(`Total items: ${before + 2}`);
  });
});
