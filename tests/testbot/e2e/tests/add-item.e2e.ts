import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import { pagesUrl, deleteItemsNamed } from "../support/shopping-list";

const pageTimeout = 15000;

// Each test adds an item named for its own run, so it finds that item on the page and removes it when it ends.
let name = "";

test.beforeEach(({}, testInfo) => {
  name = `Milk-tb-${Date.now()}-${testInfo.workerIndex}`;
});

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, name);
});

/** Reads N from "Total items: N" once the page has loaded the list. */
async function readTotal(page: Page): Promise<number> {
  const total = page.getByTestId("total");
  await expect(total).toHaveText(/^Total items: \d+$/);
  // The page shows "Total items: 0" before its first load; wait for the list (it always has the seed item) to render.
  await expect(page.getByTestId("items").getByRole("listitem")).not.toHaveCount(0);
  const text = (await total.textContent()) ?? "";
  return Number(text.replace("Total items: ", ""));
}

/** Fills the add-item form, submits it and checks the request it sends. */
async function addItem(page: Page, itemName: string, qty: number): Promise<void> {
  await page.getByLabel("Name").fill(itemName);
  await page.getByLabel("Quantity").fill(String(qty));
  const responsePromise = page.waitForResponse(
    (response) => response.url().endsWith("/api/items") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Add" }).click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name: itemName, qty });
}

test("adding Milk with quantity 3 on the page lists it as Milk × 3 and raises the total by 3", async ({ page }) => {
  test.setTimeout(60000);
  page.setDefaultTimeout(pageTimeout);
  page = newSkyrampPlaywrightPage(page);

  await page.goto(`${pagesUrl()}/`);
  const before = await readTotal(page);

  await addItem(page, name, 3);

  const entry = page.getByTestId("items").getByRole("listitem").filter({ hasText: name });
  await expect(entry).toHaveCount(1);
  await expect.soft(entry).toContainText(`${name} × 3`);
  await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before + 3}`);
  await expect.soft(page.getByLabel("Name")).toHaveValue("");
  await expect.soft(page.getByLabel("Quantity")).toHaveValue("1");
  await expect.soft(page.getByTestId("error")).toHaveText("");
});

test("shopper adds an item with a quantity to the shopping list", async ({ page }) => {
  test.setTimeout(60000);
  page.setDefaultTimeout(pageTimeout);
  page = newSkyrampPlaywrightPage(page);

  let before = 0;
  await test.step("1. open the shopping list and read the total", async () => {
    await page.goto(`${pagesUrl()}/`);
    before = await readTotal(page);
    await expect(page.getByTestId("items")).toBeVisible();
    await expect(page.getByTestId("total")).toHaveText(`Total items: ${before}`);
  });

  await test.step("2. add Milk with quantity 3", async () => {
    await addItem(page, name, 3);
    const entry = page.getByTestId("items").getByRole("listitem").filter({ hasText: name });
    await expect(entry).toHaveCount(1);
    await expect.soft(entry).toContainText(`${name} × 3`);
    await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before + 3}`);
    await expect.soft(page.getByTestId("error")).toHaveText("");
  });

  await test.step("outcome: after a reload the item still reads Milk × 3 and the total has grown by 3", async () => {
    await page.reload();
    const entry = page.getByTestId("items").getByRole("listitem").filter({ hasText: name });
    await expect(entry).toHaveCount(1);
    await expect.soft(entry).toContainText(`${name} × 3`);
    await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before + 3}`);
    await expect.soft(page.getByTestId("error")).toHaveText("");
  });
});
