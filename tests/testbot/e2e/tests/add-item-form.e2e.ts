// The Add form: an item added with a quantity shows that quantity in its row and in the total, without a reload.
// Recorded with the Skyramp walk helper, then fitted to the shared page object.
import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { ShoppingListPage, deleteItems, listItems, uniqueName } from "../support/shopping-list";

const name = uniqueName("Milk");

test.afterEach(async ({ request }) => {
  const mine = (await listItems(request)).filter((i) => i.name === name);
  await deleteItems(request, mine.map((i) => i.id));
});

test("adding an item with quantity 2 shows it as × 2 and adds 2 to the total without a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  await list.open();
  await list.totalValue(); // the total line reads "Total items: N"

  await list.nameInput.fill(name);
  await list.quantityInput.fill("2");
  const navigations: string[] = [];
  page.on("framenavigated", (f) => f === page.mainFrame() && navigations.push(f.url()));

  const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  const reloaded = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
  await list.addButton.click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
  expect(response.status()).toBe(201);
  await reloaded;

  await expect(list.row(name)).toHaveCount(1);
  await expect.soft(list.row(name)).toContainText(`${name} × 2`);
  // Total grows by 2 for this item; rows other tests changed meanwhile are counted from what the page shows.
  const others = await list.otherRowsQty(name);
  await expect.soft(list.total).toHaveText(`Total items: ${others + 2}`);
  await expect(list.error).toHaveText("");
  expect(navigations, "the page did not reload").toEqual([]);
});
