// The shopping list page: adding an item with a quantity shows it with that quantity and the total counts it.
// Drafted from a Skyramp walk of the add-item form, then strengthened.
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import { deleteItemsNamed, requireUrl, uniqueName, type Item } from "../support/shopping-list-api";

const pageUrl = () => requireUrl("SKYRAMP_TEST_SERVICE_URL_UI");

const made: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, ...made.splice(0));
});

/** Opens the list and returns the total it shows once the page has loaded the items: the sum of their qty. */
async function openList(page: Page): Promise<number> {
  const loaded = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
  await page.goto(`${pageUrl()}/`);
  const items: Item[] = await (await loaded).json();
  const total = items.reduce((sum, item) => sum + item.qty, 0);
  await expect(page.getByTestId("total")).toHaveText(`Total items: ${total}`);
  return total;
}

/** Fills the add-item form and clicks Add; checks the POST it sends carries the name and qty typed. */
async function addThroughForm(page: Page, name: string, qty: number) {
  made.push(name);
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Quantity").fill(String(qty));
  const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  const reloaded = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
  await page.getByRole("button", { name: "Add" }).click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name, qty });
  await reloaded;
}

const listEntry = (page: Page, name: string) =>
  page.getByTestId("items").getByRole("listitem").filter({ hasText: name });

test("adding an item with quantity 2 lists it as × 2 without a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Milk");
  await openList(page);
  await addThroughForm(page, name, 2);
  await expect(listEntry(page, name)).toHaveText(`${name} × 2Remove`);
});

test("adding an item with quantity 2 raises Total items by exactly 2", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Milk");
  const before = await openList(page);
  await addThroughForm(page, name, 2);
  await expect(listEntry(page, name)).toHaveCount(1);
  await expect(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
});

test("adding Milk with quantity 2 lists it, counts it, shows no error and resets the form", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Milk");
  const before = await openList(page);
  await addThroughForm(page, name, 2);
  await expect.soft(listEntry(page, name)).toHaveText(`${name} × 2Remove`);
  await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
  await expect.soft(page.getByTestId("error")).toHaveText("");
  await expect(page.getByLabel("Name")).toHaveValue("");
  await expect(page.getByLabel("Quantity")).toHaveValue("1");
});

test("journey: add an item with a quantity to the shopping list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Milk");
  let before = 0;

  await test.step("1. open the shopping list and note the total", async () => {
    before = await openList(page);
    await expect.soft(page.getByTestId("items").getByRole("listitem").filter({ hasText: "Apple × 3" })).toHaveCount(1);
    await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before}`);
  });

  await test.step("2. type the name and quantity 2, then click Add", async () => {
    await addThroughForm(page, name, 2);
    await expect.soft(listEntry(page, name)).toHaveText(`${name} × 2Remove`);
    await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
    await expect.soft(page.getByTestId("error")).toHaveText("");
  });
});
