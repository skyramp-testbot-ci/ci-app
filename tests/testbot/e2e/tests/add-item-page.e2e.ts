import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, uniqueName } from "../support/items";
import { ShoppingListPage } from "../support/shopping-list-page";

// Adding an item on the page shows it with the quantity entered, and the total counts that quantity.

const pageTimeout = 15000;

test.use({ viewport: { width: 1280, height: 900 } });

let added: string[] = [];

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(pageTimeout);
});

test.afterEach(async ({ page }) => {
  for (const name of added) await deleteItemsNamed(page.request, name);
  added = [];
});

/** Fills the form and clicks Add, checking the request it sends carries the name and quantity entered. */
async function addItem(list: ShoppingListPage, name: string, qty: number) {
  added.push(name);
  await list.nameInput.fill(name);
  await list.quantityInput.fill(String(qty));
  await expect(list.nameInput).toHaveValue(name);
  await expect(list.quantityInput).toHaveValue(String(qty));
  const responsePromise = list.page.waitForResponse(
    (r) => r.url().endsWith("/api/items") && r.request().method() === "POST",
  );
  await list.addButton.click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name, qty });
  expect(response.status()).toBe(201);
}

test("an item added with quantity 2 is listed with quantity 2 without a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Milk");
  await list.open();
  await addItem(list, name, 2);
  await expect(list.row(name)).toHaveCount(1);
  await expect(list.row(name)).toHaveText(ShoppingListPage.rowText(name, 2));
  await expect(list.error).toHaveText("");
});

test("the total rises by the quantity of the added item", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Milk");
  await list.open();
  const before = await list.totalCount();
  await addItem(list, name, 2);
  await expect(list.row(name)).toHaveCount(1);
  await expect(list.total).toHaveText(`Total items: ${before + 2}`);
});

test("an item added with quantity 3 shows quantity 3 after Add and after a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Butter");
  await list.open();
  await addItem(list, name, 3);
  await expect.soft(list.row(name)).toHaveText(ShoppingListPage.rowText(name, 3));
  await list.open();
  await expect(list.row(name)).toHaveText(ShoppingListPage.rowText(name, 3));
});
