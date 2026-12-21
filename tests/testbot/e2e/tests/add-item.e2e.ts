// Adding an item with a quantity on the shopping list page: the row shows the quantity and the total counts it.
// Drafted from Skyramp walks of the add-item form, then strengthened.
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import { appUrl, deleteItemsNamed, uniqueName } from "../support/shopping-list-api";

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

function rows(page: Page) {
  return page.getByTestId("items").getByRole("listitem");
}

function rowOf(page: Page, name: string) {
  return rows(page).filter({ hasText: name });
}

/** Total items as shown, and the name and quantity each row shows ("<name> × <qty>" before its Remove button). */
async function readList(page: Page) {
  const total = (await page.getByTestId("total").textContent()) ?? "";
  const shown = (await rows(page).allTextContents()).map((rowText) => {
    const text = rowText.replace(/Remove$/, "");
    const at = text.lastIndexOf(" × ");
    return { name: text.slice(0, at), qty: Number(text.slice(at + 3)) };
  });
  return { total, shown };
}

/** How much Total items shows beyond the quantities of every row but the named one, all read from one rendering. */
async function totalBeyondOtherRows(page: Page, name: string): Promise<number> {
  const { total, shown } = await readList(page);
  expect(total).toMatch(/^Total items: \d+$/);
  const others = shown.filter((row) => row.name !== name).reduce((sum, row) => sum + row.qty, 0);
  return Number(total.slice("Total items: ".length)) - others;
}

/** Fills the form and clicks Add, checking the POST it sends carries the name and quantity typed. */
async function addThroughForm(page: Page, name: string, qty: number) {
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Quantity").fill(String(qty));
  const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Add" }).click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name, qty });
  expect(response.status()).toBe(201);
}

test("adding Milk with quantity 2 shows the row Milk × 2 without a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Milk");
  created.push(name);
  await page.goto(`${appUrl()}/`);
  await expect(page.getByTestId("total")).toContainText("Total items:");
  await addThroughForm(page, name, 2);
  await expect(rowOf(page, name)).toHaveCount(1);
  await expect(rowOf(page, name)).toHaveText(`${name} × 2Remove`);
  await expect(rowOf(page, name).getByRole("button", { name: "Remove" })).toBeVisible();
});

test("Total items counts the quantity of the item just added", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Milk");
  created.push(name);
  await page.goto(`${appUrl()}/`);
  await expect(page.getByTestId("total")).toContainText("Total items:");
  await addThroughForm(page, name, 2);
  await expect(rowOf(page, name)).toHaveCount(1);
  // Total items is the other rows' quantities plus the 2 just added; read from one rendering, so other tests' items do not matter.
  await expect.poll(() => totalBeyondOtherRows(page, name)).toBe(2);
  await expect
    .poll(async () => {
      const { total, shown } = await readList(page);
      return total === `Total items: ${shown.reduce((sum, row) => sum + row.qty, 0)}`;
    })
    .toBe(true);
});

test("user adds an item with a quantity to the shopping list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = uniqueName("Milk");
  created.push(name);

  await test.step("1. open the shopping list and read the total", async () => {
    await page.goto(`${appUrl()}/`);
    await expect(page.getByTestId("total")).toHaveText(/^Total items: \d+$/);
    await expect(rows(page).filter({ hasText: "Apple" })).toHaveCount(1);
  });

  await test.step("2. add Milk with quantity 2 through the form", async () => {
    await addThroughForm(page, name, 2);
    await expect(rowOf(page, name)).toHaveCount(1);
    await expect(page.getByTestId("error")).toHaveText("");
    await expect.soft(rowOf(page, name)).toHaveText(`${name} × 2Remove`);
    await expect.configure({ soft: true }).poll(() => totalBeyondOtherRows(page, name)).toBe(2);
  });
});
