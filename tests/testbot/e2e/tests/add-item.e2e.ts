// Journey: add an item with a quantity to the shopping list, through the page only.
import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import { ShoppingListPage, removeItems, uniqueName } from "../support/shopping-list";

test.use({ viewport: { width: 1280, height: 900 } });

// A failed check goes on to the next one, so one defect does not hide the rest.
const softly = expect.configure({ soft: true });

const name = uniqueName("Milk");

test.afterEach(async ({ request }) => {
  await removeItems(request, { names: [name] });
});

test("add an item with a quantity to the shopping list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page as Page);

  await test.step("1. open the list and see the items and total", async () => {
    await list.open();
    await expect(list.total).toHaveText(/^Total items: \d+$/);
    expect.soft(await list.totalCount()).toBe(await list.otherQuantities(name));
  });

  await test.step("2. add Milk with quantity 2", async () => {
    await list.nameInput.fill(name);
    await list.qtyInput.fill("2");
    await expect(list.qtyInput).toHaveValue("2");
    const responsePromise = page.waitForResponse(
      (response) => response.url().endsWith("/api/items") && response.request().method() === "POST",
    );
    await list.addButton.click();
    const response = await responsePromise;
    checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
    expect.soft(response.status()).toBe(201);

    await expect(list.entry(name)).toHaveCount(1);
    await expect.soft(list.entry(name)).toContainText(`${name} × 2`);
    // Other tests may add items meanwhile: the total must be the other listed quantities plus the 2 entered here.
    await softly
      .poll(async () => (await list.totalCount()) - (await list.otherQuantities(name)), {
        message: "what the total counts for the new item",
      })
      .toBe(2);
    await expect.soft(list.error).toHaveText("");
  });

  await test.step("outcome: after a reload, Milk × 2 is on the list and the total counts it", async () => {
    await page.reload();
    await expect(list.entry(name)).toHaveCount(1);
    await expect.soft(list.entry(name)).toContainText(`${name} × 2`);
    await softly
      .poll(async () => (await list.totalCount()) - (await list.otherQuantities(name)), {
        message: "what the total counts for the new item",
      })
      .toBe(2);
  });
});
