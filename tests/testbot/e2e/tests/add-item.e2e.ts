import type { Page } from "@playwright/test";
import { checkRequestPayload, expect, newSkyrampPlaywrightPage, test } from "@skyramp/skyramp";
import { addressFrom, deleteItemsNamed, postItem, uniqueName } from "../support/items";

let listedName: string;
let name: string;

// One item is always listed first, so the total can be read once the list has loaded.
test.beforeEach(async ({ request }) => {
  listedName = uniqueName("Listed");
  name = uniqueName("Oranges");
  const response = await postItem(request, { name: listedName, qty: 1 });
  expect(response.status()).toBe(201);
});

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, [listedName, name]);
});

const rowOf = (page: Page, itemName: string) => page.getByTestId("items").getByRole("listitem").filter({ hasText: itemName });

/** The whole text of an item's row, which ends with its Remove button. */
const rowText = (itemName: string, qty: number) => `${itemName} × ${qty}Remove`;

async function openList(page: Page) {
  await page.goto(`${addressFrom("SKYRAMP_TEST_SERVICE_URL_UI")}/`);
  await expect(page.getByRole("heading", { name: "Shopping list", exact: true })).toBeVisible();
  await expect(rowOf(page, listedName)).toBeVisible();
}

/** The number in "Total items: N". The page sets it together with the rows, so read it after a row is shown. */
async function readTotal(page: Page): Promise<number> {
  const total = page.getByTestId("total");
  await expect(total).toHaveText(/^Total items: \d+$/);
  return Number((await total.innerText()).replace("Total items: ", ""));
}

async function fillForm(page: Page, itemName: string, qty: number) {
  await page.getByLabel("Name", { exact: true }).fill(itemName);
  await page.getByLabel("Quantity").fill(String(qty));
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue(itemName);
  await expect(page.getByLabel("Quantity")).toHaveValue(String(qty));
}

/** Clicks Add, checks the page sent what was entered, and waits for the new row. */
async function clickAdd(page: Page, itemName: string, qty: number) {
  const posted = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/items");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name: itemName, qty });
  expect(response.status()).toBe(201);
  await expect(rowOf(page, itemName)).toBeVisible();
}

test("the new row shows the quantity entered, also after a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  await openList(page);
  await fillForm(page, name, 3);
  await clickAdd(page, name, 3);
  await expect.soft(rowOf(page, name)).toHaveText(rowText(name, 3));

  await page.reload();
  await expect(rowOf(page, name)).toHaveText(rowText(name, 3));
});

test("the total rises by the quantity entered", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  await openList(page);
  const before = await readTotal(page);
  await fillForm(page, name, 3);
  await clickAdd(page, name, 3);
  await expect(page.getByTestId("total")).toHaveText(`Total items: ${before + 3}`);
});

test("add an item with a quantity to the shopping list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  let before = 0;

  await test.step("open the shopping list", async () => {
    await openList(page);
    before = await readTotal(page);
  });

  await test.step("enter a name and quantity 3", async () => {
    await fillForm(page, name, 3);
  });

  await test.step("click Add", async () => {
    await clickAdd(page, name, 3);
    await expect.soft(rowOf(page, name)).toHaveText(rowText(name, 3));
    await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before + 3}`);
    await expect.soft(page.getByTestId("error")).toHaveText("");
  });

  await test.step("reload the page", async () => {
    await page.reload();
    await expect(rowOf(page, name)).toBeVisible();
    await expect.soft(rowOf(page, name)).toHaveText(rowText(name, 3));
    await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${before + 3}`);
  });
});
