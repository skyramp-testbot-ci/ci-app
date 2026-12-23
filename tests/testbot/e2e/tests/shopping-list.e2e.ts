// Adding an item through the page's form: its row, the total, and the whole flow.
import type { Page } from "@playwright/test";
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, listItems, pageUrl, uniqueName } from "../support/items";

let names: string[] = [];

function newName(label: string): string {
  const name = uniqueName(label, "ui");
  names.push(name);
  return name;
}

const rowOf = (page: Page, name: string) => page.getByTestId("items").getByRole("listitem").filter({ hasText: name });

/** The text of an item's row: the item, then the label of the row's button. */
const rowText = (name: string, qty: number) => `${name} × ${qty}Remove`;

/** Opens the page and waits until it shows the stored items; the total is set together with the rows. */
async function openList(page: Page, itemCount: number): Promise<void> {
  await page.goto(pageUrl());
  await expect(page.getByRole("heading", { name: "Shopping list" })).toBeVisible();
  await expect(page.getByTestId("items").getByRole("listitem")).toHaveCount(itemCount);
}

async function readTotal(page: Page): Promise<number> {
  const total = page.getByTestId("total");
  await expect(total).toHaveText(/^Total items: \d+$/);
  return Number((await total.innerText()).replace("Total items: ", ""));
}

async function fillForm(page: Page, name: string, qty: number): Promise<void> {
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Quantity").fill(String(qty));
  await expect(page.getByLabel("Name")).toHaveValue(name);
  await expect(page.getByLabel("Quantity")).toHaveValue(String(qty));
}

/** Clicks Add, checks the request the page sends, and waits for the item's one row. */
async function submitForm(page: Page, name: string, qty: number): Promise<void> {
  const posted = page.waitForResponse(
    (response) => response.request().method() === "POST" && new URL(response.url()).pathname === "/api/items",
  );
  await page.getByRole("button", { name: "Add" }).click();
  checkRequestPayload((await posted).request().postDataJSON(), { name, qty });
  await expect(rowOf(page, name)).toHaveCount(1);
}

test.beforeEach(() => {
  names = [];
});

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, names);
});

test("an item added through the form is listed with the quantity entered", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = newName("Tea");
  await openList(page, (await listItems(request)).length);

  await fillForm(page, name, 4);
  await submitForm(page, name, 4);
  await expect.soft(rowOf(page, name), "the new row").toHaveText(rowText(name, 4));
  await expect.soft(page.getByTestId("error"), "the error line").toHaveText("");

  await page.reload();
  await expect(rowOf(page, name)).toHaveCount(1);
  await expect.soft(rowOf(page, name), "the row after a reload").toHaveText(rowText(name, 4));
});

test("the total rises by the quantity entered", async ({ page, request }) => {
  page = newSkyrampPlaywrightPage(page);
  const name = newName("Jam");
  await openList(page, (await listItems(request)).length);
  const before = await readTotal(page);

  await fillForm(page, name, 4);
  await submitForm(page, name, 4);
  await expect.soft(page.getByTestId("total"), "the total").toHaveText(`Total items: ${before + 4}`);

  await page.reload();
  await expect(rowOf(page, name)).toHaveCount(1);
  await expect.soft(page.getByTestId("total"), "the total after a reload").toHaveText(`Total items: ${before + 4}`);
});

test("add an item with a quantity to the shopping list", async ({ page, request }) => {
  test.setTimeout(60_000);
  page = newSkyrampPlaywrightPage(page);
  const name = newName("Rye");
  let before = 0;

  await test.step("1. open the shopping list and read the total", async () => {
    await openList(page, (await listItems(request)).length);
    before = await readTotal(page);
  });

  await test.step("2. enter a name and the quantity 4", async () => {
    await fillForm(page, name, 4);
  });

  await test.step("3. click Add", async () => {
    await submitForm(page, name, 4);
    await expect.soft(rowOf(page, name), "the new row").toHaveText(rowText(name, 4));
    await expect.soft(page.getByTestId("total"), "the total").toHaveText(`Total items: ${before + 4}`);
    await expect.soft(page.getByTestId("error"), "the error line").toHaveText("");
  });

  await test.step("4. reload the page", async () => {
    await page.reload();
    await expect(rowOf(page, name)).toHaveCount(1);
    await expect.soft(rowOf(page, name), "the row after a reload").toHaveText(rowText(name, 4));
    await expect.soft(page.getByTestId("total"), "the total after a reload").toHaveText(`Total items: ${before + 4}`);
  });
});
