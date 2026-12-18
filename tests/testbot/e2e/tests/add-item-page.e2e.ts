// The add form on /: the new item and the total show the quantity entered, without a reload.
import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import { ShoppingListPage, removeItems, uniqueName } from "../support/shopping-list";

test.use({ viewport: { width: 1280, height: 900 } });

let made: string[] = [];

test.afterEach(async ({ request }) => {
  await removeItems(request, { names: made });
  made = [];
});

/** Fills the form with name and quantity 2, clicks Add and checks the request it sent. */
async function addThroughForm(list: ShoppingListPage, name: string) {
  made.push(name);
  await list.nameInput.fill(name);
  await list.qtyInput.fill("2");
  await expect(list.qtyInput).toHaveValue("2");
  const responsePromise = list.page.waitForResponse(
    (response) => response.url().endsWith("/api/items") && response.request().method() === "POST",
  );
  await list.addButton.click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
  expect(response.status()).toBe(201);
}

test("adding an item with quantity 2 through the form lists it with quantity 2", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page as Page);
  const name = uniqueName("Milk");
  await list.open();
  let reloaded = false;
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) reloaded = true;
  });

  await addThroughForm(list, name);

  await expect(list.entry(name)).toHaveCount(1);
  await expect(list.entry(name)).toContainText(`${name} × 2`);
  await expect(list.error).toHaveText("");
  expect(reloaded).toBe(false);
});

test("the total counts the quantity entered for the new item", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page as Page);
  const name = uniqueName("Milk");
  await list.open();
  const before = await list.totalCount();
  expect(before).toBe(await list.otherQuantities(name));

  await addThroughForm(list, name);

  await expect(list.entry(name)).toHaveCount(1);
  // Other tests may add items to the same app meanwhile, so the total is checked against what the page lists
  // besides this item: it must be those quantities plus the 2 entered here (on a quiet app, before + 2).
  await expect
    .poll(async () => (await list.totalCount()) - (await list.otherQuantities(name)), {
      message: "what the total counts for the new item",
    })
    .toBe(2);
});
