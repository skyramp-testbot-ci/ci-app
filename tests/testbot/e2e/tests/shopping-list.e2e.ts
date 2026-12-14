import { checkRequestPayload, expect, newSkyrampPlaywrightPage, test } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import { type Item, deleteItemsNamed, serviceUrl, uniqueName } from "../support/shopping-list-api";

// Adding an item on the shopping list page must show it with the quantity entered,
// and raise "Total items" by that quantity.

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

function totalOf(items: Item[]): number {
  return items.reduce((sum, item) => sum + item.qty, 0);
}

/** Opens the page, waits for its list to load and returns the total that list adds up to. */
async function openList(page: Page): Promise<number> {
  const loaded = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
  await page.goto(`${serviceUrl("SKYRAMP_TEST_SERVICE_URL_UI")}/`);
  const before = totalOf((await (await loaded).json()) as Item[]);
  await expect(page.getByTestId("total")).toHaveText(`Total items: ${before}`);
  return before;
}

/** Fills the form and clicks Add, checking the request the page sends. */
async function addItem(page: Page, name: string, qty: number): Promise<void> {
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Quantity").fill(String(qty));
  const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Add" }).click();
  checkRequestPayload((await posted).request().postDataJSON(), { name, qty });
}

function itemRow(page: Page, name: string) {
  return page.getByTestId("items").getByRole("listitem").filter({ hasText: name });
}

test("adding Milk with quantity 2 lists it as Milk × 2 with no error", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Milk");
  created.push(name);
  await openList(page);
  await addItem(page, name, 2);

  const row = itemRow(page, name);
  await expect(row).toHaveCount(1);
  await expect(row).toHaveText(new RegExp(`^${name} × 2Remove$`));
  await expect(row.getByRole("button", { name: "Remove" })).toBeVisible();
  await expect(page.getByTestId("error")).toHaveText("");
});

test("adding Milk with quantity 2 raises Total items by 2, also after a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Milk");
  created.push(name);
  const before = await openList(page);
  await addItem(page, name, 2);

  await expect(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
  await page.reload();
  await expect(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
  await expect(itemRow(page, name)).toHaveText(new RegExp(`^${name} × 2Remove$`));
});

test("adding Milk with quantity 3 lists Milk × 3 and raises Total items by 3", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Milk");
  created.push(name);
  const before = await openList(page);
  await addItem(page, name, 3);

  await expect(itemRow(page, name)).toHaveText(new RegExp(`^${name} × 3Remove$`));
  await expect(page.getByTestId("total")).toHaveText(`Total items: ${before + 3}`);
});

test("journey: add an item with a quantity to the shopping list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Milk");
  created.push(name);
  let before = 0;

  await test.step("1. open the shopping list and note the total", async () => {
    before = await openList(page);
    await expect.soft(page.getByTestId("items").getByRole("listitem")).not.toHaveCount(0);
  });

  await test.step("2. type the name and a quantity of 2", async () => {
    await page.getByLabel("Name").fill(name);
    await page.getByLabel("Quantity").fill("2");
    await expect.soft(page.getByLabel("Name")).toHaveValue(name);
    await expect.soft(page.getByLabel("Quantity")).toHaveValue("2");
    await expect.soft(itemRow(page, name)).toHaveCount(0);
  });

  await test.step("3. click Add", async () => {
    const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    await page.getByRole("button", { name: "Add" }).click();
    checkRequestPayload((await posted).request().postDataJSON(), { name, qty: 2 });
    await expect.soft(itemRow(page, name)).toHaveText(new RegExp(`^${name} × 2Remove$`));
    await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
    await expect.soft(page.getByTestId("error")).toHaveText("");
  });

  await test.step("4. reload the page", async () => {
    await page.reload();
    await expect.soft(itemRow(page, name)).toHaveText(new RegExp(`^${name} × 2Remove$`));
    await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
  });
});
