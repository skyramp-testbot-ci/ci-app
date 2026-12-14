// Adding an item through the page form shows it with the quantity entered and raises Total items by that much.
import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { ShoppingListPage, deleteItemsNamed, uniqueName } from "../support/shopping-list";

const made: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, made.splice(0));
});

test("adding an item with Quantity 2 shows it as × 2 and raises Total items by 2", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Eggs");
  made.push(name);

  await list.open();
  const totalBefore = await list.totalCount();

  await list.nameInput.fill(name);
  await list.quantityInput.fill("2");
  const responsePromise = page.waitForResponse(
    (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
  );
  await list.addButton.click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });

  await expect(list.line(name)).toHaveCount(1);
  await expect(list.line(name)).toContainText(`${name} × 2`);
  await expect(list.error).toHaveText("");
  await expect(list.total).toHaveText(`Total items: ${totalBefore + 2}`);
});
