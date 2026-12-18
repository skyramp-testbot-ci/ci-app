// The add form on / shows the quantity entered, and the total counts it.
import { test, expect } from "@playwright/test";
import { checkRequestPayload } from "@skyramp/skyramp";
import { deleteItemsNamed, uniqueName } from "../support/items-api";
import { ShoppingListPage } from "../support/shopping-list-page";

let milk: string;

test.beforeEach(() => {
  milk = uniqueName("Milk");
});

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, [milk]);
});

test("an item added with quantity 2 is listed with quantity 2", async ({ page }) => {
  const list = new ShoppingListPage(page);
  await list.open();
  const posted = await list.add(milk, 2);
  checkRequestPayload(posted, { name: milk, qty: 2 });
  await expect(list.row(milk)).toHaveText(`${milk} × 2Remove`);
  await expect(list.row(milk).getByRole("button", { name: "Remove" })).toBeVisible();
  await expect(list.error).toHaveText("");
});

test("the total counts the added item's quantity", async ({ page }) => {
  const list = new ShoppingListPage(page);
  await list.open();
  const before = await list.totalCount();
  await list.add(milk, 2);
  await expect(list.row(milk)).toHaveCount(1);
  await expect(list.total).toHaveText(`Total items: ${before + 2}`);
});

test("the added item and its quantity remain after a reload", async ({ page }) => {
  const list = new ShoppingListPage(page);
  await list.open();
  const before = await list.totalCount();
  await list.add(milk, 2);
  await expect(list.row(milk)).toHaveCount(1);
  await list.page.reload();
  await expect(list.items).toContainText("Apple × 3");
  await expect.soft(list.row(milk)).toHaveText(`${milk} × 2Remove`);
  await expect(list.total).toHaveText(`Total items: ${before + 2}`);
});
