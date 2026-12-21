// The shopping list page: an item added through its Add form is listed with the quantity entered and counted in
// Total items, also after a reload.
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import { ShoppingListPage, deleteItems, listItems } from "../support/shopping-list";

let created: number[] = [];

// The rows are found by name, so the list starts with no other Milk item (one an earlier run left behind).
test.beforeEach(async ({ request }) => {
  const leftovers = (await listItems(request)).filter((item) => item.name === "Milk").map((item) => item.id);
  await deleteItems(request, leftovers);
});

test.afterEach(async ({ request }) => {
  await deleteItems(request, created);
  created = [];
});

/** Fills the Add form with Milk and 2, clicks Add, checks the request it sends, and records the new item's id. */
async function addMilkTimesTwo(list: ShoppingListPage): Promise<void> {
  await list.name.fill("Milk");
  await list.quantity.fill("2");
  const responsePromise = list.page.waitForResponse(
    (response) => response.url().endsWith("/api/items") && response.request().method() === "POST",
  );
  await list.add.click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name: "Milk", qty: 2 });
  const body = await response.json();
  if (typeof body?.id === "number") created.push(body.id);
}

async function openList(page: Page): Promise<ShoppingListPage> {
  const list = new ShoppingListPage(newSkyrampPlaywrightPage(page));
  await list.open();
  await expect(list.rows("Apple")).toHaveText(/^Apple × 3\s*Remove$/);
  return list;
}

test("adding Milk with quantity 2 lists Milk × 2 and adds 2 to Total items", async ({ page }) => {
  const list = await openList(page);
  const before = await list.totalCount();

  await addMilkTimesTwo(list);

  await expect(list.rows("Milk")).toHaveCount(1);
  await expect.soft(list.rows("Milk")).toHaveText(/^Milk × 2\s*Remove$/);
  await expect.soft(list.rows("Milk").getByRole("button", { name: "Remove" })).toBeVisible();
  await expect.soft(list.total).toHaveText(`Total items: ${before + 2}`);
  await expect.soft(list.error).toHaveText("");
  await expect.soft(list.name).toHaveValue("");
  await expect.soft(list.quantity).toHaveValue("1");
});

test("Milk × 2 added through the form is still listed with the same total after a reload", async ({ page }) => {
  const list = await openList(page);
  const before = await list.totalCount();
  await addMilkTimesTwo(list);
  await expect(list.rows("Milk")).toHaveCount(1);

  await list.page.reload();
  await expect(list.rows("Apple")).toHaveText(/^Apple × 3\s*Remove$/);
  await expect.soft(list.rows("Milk")).toHaveText(/^Milk × 2\s*Remove$/);
  await expect.soft(list.total).toHaveText(`Total items: ${before + 2}`);
});

test("user adds an item with a quantity to the shopping list", async ({ page, request }) => {
  let list!: ShoppingListPage;
  let before = 0;

  await test.step("1. opens the shopping list and sees Apple × 3 and the total", async () => {
    list = await openList(page);
    // On a fresh app the list holds only Apple × 3, so Total items reads 3.
    const expected = (await listItems(request)).reduce((sum, item) => sum + item.qty, 0);
    await expect.soft(list.total).toHaveText(`Total items: ${expected}`);
    before = await list.totalCount();
  });

  await test.step("2. adds Milk with quantity 2 through the form", async () => {
    await addMilkTimesTwo(list);
    await expect(list.rows("Milk")).toHaveCount(1);
    await expect.soft(list.rows("Milk")).toHaveText(/^Milk × 2\s*Remove$/);
    await expect.soft(list.total).toHaveText(`Total items: ${before + 2}`);
    await expect.soft(list.error).toHaveText("");
  });

  await test.step("3. reloads and still sees Milk × 2 and the same total", async () => {
    await list.page.reload();
    await expect(list.rows("Apple")).toHaveText(/^Apple × 3\s*Remove$/);
    await expect.soft(list.rows("Milk")).toHaveText(/^Milk × 2\s*Remove$/);
    await expect.soft(list.total).toHaveText(`Total items: ${before + 2}`);
  });
});
