// Browser tests of the shopping list page: adding an item with a quantity shows that quantity and adds it to the total.
// Drafted from a Skyramp walk of the add form, then given the checks each case expects.
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import { deleteItemsNamed, pageUrl, uniqueName } from "../support/shopping-list-app";

const items = (page: Page) => page.getByTestId("items");
const total = (page: Page) => page.getByTestId("total");
const errorText = (page: Page) => page.getByTestId("error");
const nameBox = (page: Page) => page.getByRole("textbox", { name: "Name" });
const qtyBox = (page: Page) => page.getByRole("spinbutton", { name: "Quantity" });
const entry = (page: Page, name: string) => items(page).getByRole("listitem").filter({ hasText: `${name} × ` });

/** Opens the list, waits for it to load, and returns N from "Total items: N". */
async function openListAndReadTotal(page: Page): Promise<number> {
  await page.goto(`${pageUrl()}/`);
  await expect(items(page).getByRole("listitem").filter({ hasText: /^Apple × / })).toBeVisible();
  const text = (await total(page).textContent()) ?? "";
  const match = text.match(/^Total items: (\d+)$/);
  expect(match, `total reads "${text}"`).not.toBeNull();
  return Number(match![1]);
}

/** Adds an item through the form and checks the request the page sends carries the name and qty entered. */
async function addThroughForm(page: Page, name: string, qty: number): Promise<void> {
  await nameBox(page).fill(name);
  await qtyBox(page).fill(String(qty));
  const responsePromise = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Add" }).click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name, qty });
  expect(response.status()).toBe(201);
}

test.describe("shopping list page: adding an item with a quantity", () => {
  let name = "";

  test.beforeEach(() => {
    name = uniqueName("Milk");
  });

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, name);
  });

  test("the list shows the new item with the quantity entered, without a reload", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    await openListAndReadTotal(page);
    await addThroughForm(page, name, 2);

    await expect.soft(entry(page, name)).toHaveText(`${name} × 2Remove`);
    await expect.soft(errorText(page)).toHaveText("");
    await expect.soft(nameBox(page)).toHaveValue("");
    await expect.soft(qtyBox(page)).toHaveValue("1");
  });

  test("Total items rises by the quantity entered", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const before = await openListAndReadTotal(page);
    await addThroughForm(page, name, 2);

    await expect(entry(page, name)).toHaveCount(1);
    await expect(total(page)).toHaveText(`Total items: ${before + 2}`);
  });

  test("the added item keeps its quantity and the total after a reload", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const before = await openListAndReadTotal(page);
    await addThroughForm(page, name, 2);
    await expect.soft(entry(page, name)).toHaveText(`${name} × 2Remove`);
    await expect.soft(total(page)).toHaveText(`Total items: ${before + 2}`);

    await page.reload();
    await expect.soft(entry(page, name)).toHaveText(`${name} × 2Remove`);
    await expect.soft(total(page)).toHaveText(`Total items: ${before + 2}`);
  });

  test("shopper adds an item with a quantity to the shopping list", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    let before = 0;

    await test.step("1. open the shopping list and note the total", async () => {
      before = await openListAndReadTotal(page);
      await expect.soft(items(page).getByRole("listitem").filter({ hasText: /^Apple × 3Remove$/ })).toHaveCount(1);
      await expect.soft(total(page)).toHaveText(`Total items: ${before}`);
    });

    await test.step("2. add Milk with quantity 2", async () => {
      await addThroughForm(page, name, 2);
      await expect.soft(entry(page, name)).toHaveText(`${name} × 2Remove`);
      await expect.soft(total(page)).toHaveText(`Total items: ${before + 2}`);
      await expect.soft(errorText(page)).toHaveText("");
    });

    await test.step("3. reload: the item and the total stay", async () => {
      await page.reload();
      await expect.soft(entry(page, name)).toHaveText(`${name} × 2Remove`);
      await expect.soft(total(page)).toHaveText(`Total items: ${before + 2}`);
    });
  });
});
