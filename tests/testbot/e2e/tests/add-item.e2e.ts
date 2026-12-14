// Drafted with the Skyramp walk helper (add_item.spec.ts), then strengthened.
import { test, checkRequestPayload, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import { appUrl, deleteItemsNamed, uniqueName, type Item } from "../support/shopping-list-api";

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

/** Opens the list and waits until it shows what GET /api/items answered; returns the total it shows. */
async function openList(page: Page): Promise<number> {
  const loaded = page.waitForResponse((r) => r.request().method() === "GET" && new URL(r.url()).pathname === "/api/items");
  await page.goto(`${appUrl()}/`);
  const items: Item[] = await (await loaded).json();
  const total = items.reduce((sum, item) => sum + item.qty, 0);
  await expect(page.getByTestId("total")).toHaveText(`Total items: ${total}`);
  return total;
}

/** Fills the add-item form and submits it, checking the request carries the name and qty typed. */
async function addItem(page: Page, name: string, qty: number): Promise<void> {
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Quantity").fill(String(qty));
  const posted = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/items");
  await page.getByRole("button", { name: "Add" }).click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name, qty });
  expect(response.status()).toBe(201);
}

function listItem(page: Page, name: string) {
  return page.getByTestId("items").getByRole("listitem").filter({ hasText: name });
}

test.describe("adding an item with a quantity on the shopping list page", () => {
  test("the list shows the item with its quantity without a reload", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName("Milk");
    created.push(name);
    await openList(page);
    await addItem(page, name, 2);

    const item = listItem(page, name);
    await expect(item).toHaveText(`${name} × 2Remove`);
    await expect(item.getByRole("button", { name: "Remove" })).toBeVisible();
    await expect(page.getByTestId("error")).toHaveText("");
    await expect(page.getByLabel("Name")).toHaveValue("");
    await expect(page.getByLabel("Quantity")).toHaveValue("1");
  });

  test("Total items rises by the quantity added", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName("Milk");
    created.push(name);
    const before = await openList(page);
    await addItem(page, name, 2);
    await expect(listItem(page, name)).toBeVisible();
    await expect(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
  });

  test("the added quantity is still shown after a reload", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName("Milk");
    created.push(name);
    const before = await openList(page);
    await addItem(page, name, 2);
    await expect(listItem(page, name)).toBeVisible();

    await page.reload();
    await expect(listItem(page, name)).toHaveText(`${name} × 2Remove`);
    await expect(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
  });
});

test("journey: add an item with a quantity to the shopping list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Milk");
  created.push(name);
  let before = 0;

  await test.step("1. open the shopping list and note the total", async () => {
    before = await openList(page);
    await expect(page.getByTestId("items")).toBeVisible();
    await expect(page.getByTestId("total")).toHaveText(/^Total items: \d+$/);
  });

  await test.step("2. type the name and quantity 2, then click Add", async () => {
    await addItem(page, name, 2);
    await expect.soft(listItem(page, name)).toHaveText(`${name} × 2Remove`);
    await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
    await expect.soft(page.getByTestId("error")).toHaveText("");
  });

  await test.step("3. reload the page", async () => {
    await page.reload();
    await expect.soft(listItem(page, name)).toHaveText(`${name} × 2Remove`);
    await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
  });
});
