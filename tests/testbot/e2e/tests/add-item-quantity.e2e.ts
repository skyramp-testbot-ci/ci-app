import { test, expect, type Page } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { appUrl, deleteItemsNamed, runTag } from "../support/shopping-list-api";

// The shopping list page: adding an item with a quantity shows it with that quantity and adds it to Total items.
const pagesUrl = () => appUrl("SKYRAMP_TEST_SERVICE_URL_UI");
const made: string[] = [];

test.use({ viewport: { width: 1280, height: 900 } });

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, made.splice(0));
});

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function openList(page: Page): Promise<number> {
  await page.goto(`${pagesUrl()}/`);
  await expect(page.getByTestId("items").getByRole("listitem").filter({ hasText: "Apple" })).toBeVisible();
  const text = (await page.getByTestId("total").textContent()) ?? "";
  const match = /^Total items: (\d+)$/.exec(text);
  expect(match, `total line reads "${text}"`).not.toBeNull();
  return Number(match![1]);
}

/** Fills the form with name and quantity, clicks Add and checks the request the page sends. */
async function addThroughForm(page: Page, name: string, qty: number): Promise<void> {
  made.push(name);
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Quantity").fill(String(qty));
  const responsePromise = page.waitForResponse(
    (response) => response.url().endsWith("/api/items") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Add" }).click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name, qty });
  expect(response.status()).toBe(201);
}

function itemRow(page: Page, name: string) {
  return page.getByTestId("items").getByRole("listitem").filter({ hasText: name });
}

/** The entry reads "<name> × <qty>" (then its Remove button), and nothing else. */
async function expectEntry(page: Page, name: string, qty: number): Promise<void> {
  const row = itemRow(page, name);
  await expect(row).toHaveText(new RegExp(`^${escape(name)} × ${qty}\\s*Remove$`));
  await expect(row.getByRole("button", { name: "Remove" })).toBeVisible();
}

test("adding an item through the form lists it with the quantity entered", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = `Milk ${runTag()}`;
  await openList(page);
  await addThroughForm(page, name, 2);
  await expectEntry(page, name, 2);
  await expect(page.getByTestId("error")).toHaveText("");
});

test("Total items adds the quantity of the item just added", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = `Milk ${runTag()}`;
  const before = await openList(page);
  await addThroughForm(page, name, 2);
  await expect(itemRow(page, name)).toBeVisible();
  await expect(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
});

test("the added item keeps the quantity entered after a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = `Milk ${runTag()}`;
  const before = await openList(page);
  await addThroughForm(page, name, 2);
  await expect(itemRow(page, name)).toBeVisible();
  await page.reload();
  await expectEntry(page, name, 2);
  await expect(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
});

test("add an item with a quantity to the shopping list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = `Milk ${runTag()}`;
  let before = 0;

  await test.step("1. open the shopping list and note Total items", async () => {
    before = await openList(page);
    await expect.soft(itemRow(page, "Apple")).toBeVisible();
    await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before}`);
  });

  await test.step("2. add Milk with quantity 2", async () => {
    await addThroughForm(page, name, 2);
    await expect.soft(itemRow(page, name)).toHaveText(new RegExp(`^${escape(name)} × 2\\s*Remove$`));
    await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
    await expect.soft(page.getByTestId("error")).toHaveText("");
  });

  await test.step("3. reload: Milk × 2 and the total persist", async () => {
    await page.reload();
    await expect.soft(itemRow(page, name)).toHaveText(new RegExp(`^${escape(name)} × 2\\s*Remove$`));
    await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before + 2}`);
  });
});
