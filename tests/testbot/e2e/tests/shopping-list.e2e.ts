import type { Page } from "@playwright/test";
import { checkRequestPayload, expect, newSkyrampPlaywrightPage, test } from "@skyramp/skyramp";
import { removeItemsNamed, uniqueName, urlFrom, type Item } from "../support/shopping-list-items";

let names: string[] = [];

function newName(product: string): string {
  const name = uniqueName(product);
  names.push(name);
  return name;
}

const total = (page: Page) => page.getByTestId("total");
const row = (page: Page, name: string) => page.getByTestId("items").getByRole("listitem").filter({ hasText: name });
/** A row's whole text: the item, then its Remove button. */
const rowText = (name: string, qty: number) => `${name} × ${qty}Remove`;

/** Opens the page, waits until it shows the list it loaded, and returns the total of that list. */
async function openList(page: Page): Promise<number> {
  const loaded = page.waitForResponse((r) => r.request().method() === "GET" && new URL(r.url()).pathname === "/api/items");
  await page.goto(`${urlFrom("SKYRAMP_TEST_SERVICE_URL_UI")}/`);
  const items: Item[] = await (await loaded).json();
  await expect(page.getByTestId("items").getByRole("listitem")).toHaveCount(items.length);
  const sum = items.reduce((n, item) => n + item.qty, 0);
  await expect(total(page)).toHaveText(`Total items: ${sum}`);
  return sum;
}

async function fillForm(page: Page, name: string, qty: number): Promise<void> {
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Quantity").fill(String(qty));
  await expect(page.getByLabel("Name")).toHaveValue(name);
  await expect(page.getByLabel("Quantity")).toHaveValue(String(qty));
}

/** Clicks Add, checks what the form sent, and waits for the item's row. */
async function submitForm(page: Page, name: string, qty: number): Promise<void> {
  const answered = page.waitForResponse(
    (r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/items",
  );
  await page.getByRole("button", { name: "Add" }).click();
  const response = await answered;
  checkRequestPayload(response.request().postDataJSON(), { name, qty });
  expect(response.status()).toBe(201);
  await expect(row(page, name)).toHaveCount(1);
}

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(10_000);
});

test.afterEach(async ({ request }) => {
  await removeItemsNamed(request, names);
  names = [];
});

test("an item added through the form is listed with the quantity entered", async ({ page: rawPage }) => {
  const page = newSkyrampPlaywrightPage(rawPage);
  const name = newName("Pears");

  await openList(page);
  await fillForm(page, name, 4);
  await submitForm(page, name, 4);
  await expect.soft(row(page, name)).toHaveText(rowText(name, 4));

  await page.reload();
  await expect(row(page, name)).toHaveText(rowText(name, 4));
});

test("the total grows by the quantity of the added item", async ({ page: rawPage }) => {
  const page = newSkyrampPlaywrightPage(rawPage);
  const name = newName("Plums");

  const before = await openList(page);
  await fillForm(page, name, 4);
  await submitForm(page, name, 4);
  await expect(total(page)).toHaveText(`Total items: ${before + 4}`);
});

test("a shopper adds an item with a quantity and finds it after a reload", async ({ page: rawPage }) => {
  const page = newSkyrampPlaywrightPage(rawPage);
  const name = newName("Grapes");
  let before = 0;

  await test.step("open the shopping list and note the total", async () => {
    before = await openList(page);
    await expect(page.getByRole("heading", { name: "Shopping list" })).toBeVisible();
  });

  await test.step("enter a name and a quantity of 4", async () => {
    await fillForm(page, name, 4);
  });

  await test.step("click Add", async () => {
    await submitForm(page, name, 4);
    await expect.soft(row(page, name)).toHaveText(rowText(name, 4));
    await expect.soft(total(page)).toHaveText(`Total items: ${before + 4}`);
    await expect.soft(page.getByTestId("error")).toHaveText("");
    await expect.soft(page.getByLabel("Name")).toHaveValue("");
    await expect.soft(page.getByLabel("Quantity")).toHaveValue("1");
  });

  await test.step("reload the page", async () => {
    await page.reload();
    await expect.soft(row(page, name)).toHaveText(rowText(name, 4));
    await expect.soft(total(page)).toHaveText(`Total items: ${before + 4}`);
  });
});
