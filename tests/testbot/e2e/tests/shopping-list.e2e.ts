// The shopping list page keeps the quantity a user enters: in the item's row, in the total, and after a reload.
import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";

const baseUrl = process.env.SKYRAMP_TEST_BASE_URL;
if (!baseUrl) throw new Error("SKYRAMP_TEST_BASE_URL is not set: give it the address of the running app");
const itemsUrl = new URL("/api/items", baseUrl).href;

const rows = (page: Page) => page.getByTestId("items").getByRole("listitem");
const rowOf = (page: Page, name: string) => rows(page).filter({ hasText: name });
const total = (page: Page) => page.getByTestId("total");
// A row's text ends with the text of its Remove button.
const rowText = (name: string, qty: number) => `${name} × ${qty}Remove`;

/** The number the page's total shows, once the items have loaded (the app starts with one). */
async function readTotal(page: Page): Promise<number> {
  await expect(rowOf(page, "×")).not.toHaveCount(0);
  await expect(total(page)).toHaveText(/^Total items: \d+$/);
  return Number((await total(page).innerText()).replace("Total items: ", ""));
}

/** Adds an item through the form, checks the request the page sent, and waits for the item's row. */
async function addThroughForm(page: Page, name: string, qty: number): Promise<void> {
  await page.getByRole("textbox", { name: "Name" }).fill(name);
  await page.getByRole("spinbutton", { name: "Quantity" }).fill(String(qty));
  const posted = page.waitForResponse((r) => r.url() === itemsUrl && r.request().method() === "POST");
  await page.getByRole("button", { name: "Add" }).click();
  checkRequestPayload((await posted).request().postDataJSON(), { name, qty });
  await expect(rowOf(page, name)).toHaveCount(1);
}

// Each test adds one item under its own name; it is deleted here, whether the test passed or failed.
let name = "";
test.beforeEach(() => {
  name = `Milk-ui-${randomUUID()}`;
});
test.afterEach(async ({ request }) => {
  const items: { id: number; name: string }[] = await (await request.get(itemsUrl)).json();
  for (const item of items.filter((i) => i.name === name)) await request.delete(`${itemsUrl}/${item.id}`);
});

test("an item added through the form is listed with the quantity entered", async ({ page: rawPage }) => {
  const page: Page = newSkyrampPlaywrightPage(rawPage);
  await page.goto(baseUrl);
  await addThroughForm(page, name, 4);
  await expect.soft(rowOf(page, name)).toHaveText(rowText(name, 4));
  await expect.soft(page.getByTestId("error")).toHaveText("");

  await page.reload();
  await expect(rowOf(page, name)).toHaveCount(1);
  await expect.soft(rowOf(page, name)).toHaveText(rowText(name, 4));
});

test("the total goes up by the quantity entered", async ({ page: rawPage }) => {
  const page: Page = newSkyrampPlaywrightPage(rawPage);
  await page.goto(baseUrl);
  const before = await readTotal(page);
  await addThroughForm(page, name, 4);
  await expect.soft(total(page)).toHaveText(`Total items: ${before + 4}`);

  // The total is also the sum of the rows, with the new row counted as the 4 entered.
  const otherRows = await rows(page).filter({ hasNotText: name }).allInnerTexts();
  const others = otherRows.reduce((sum, text) => sum + Number(/× (\d+)\s*Remove$/.exec(text)?.[1]), 0);
  await expect.soft(total(page)).toHaveText(`Total items: ${others + 4}`);
});

test("a shopper adds an item with a quantity and still sees it, and the total, after a reload", async ({ page: rawPage }) => {
  const page: Page = newSkyrampPlaywrightPage(rawPage);
  let before = 0;

  await test.step("1. open the shopping list", async () => {
    await page.goto(baseUrl);
    await expect(page.getByRole("heading", { name: "Shopping list" })).toBeVisible();
    before = await readTotal(page);
  });

  await test.step("2. add an item with a quantity of 4", async () => {
    await addThroughForm(page, name, 4);
    await expect.soft(rowOf(page, name)).toHaveText(rowText(name, 4));
    await expect.soft(page.getByTestId("error")).toHaveText("");
    await expect.soft(total(page)).toHaveText(`Total items: ${before + 4}`);
  });

  await test.step("3. reload the page", async () => {
    await page.reload();
    await expect(rowOf(page, name)).toHaveCount(1);
    await expect.soft(rowOf(page, name)).toHaveText(rowText(name, 4));
    await expect.soft(total(page)).toHaveText(`Total items: ${before + 4}`);
  });
});
